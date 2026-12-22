import { requireAdmin } from '@/lib/adminAuth'
import { database } from '@/lib/db'
import {
  fetchLinkPreview,
  parseTwitterStatusUrl,
  resolveImageUrlCandidate,
} from '@/lib/linkPreview'
import {
  fallbackAttachmentTitle,
  MAX_MOMENT_IMAGES,
  normalizeMomentImages,
  parseHttpUrl,
  type MomentImage,
} from '@/lib/moments'
import { isPlainObject, safeHttpUrl, isSameOrigin } from '@/lib/requestValidation'
import { revalidatePath } from 'next/cache'
import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

const attachmentTypes = new Set(['film', 'music', 'book', 'link'])
const visibilityValues = new Set(['public', 'private'])
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

type ParsedAttachment = {
  type: string
  title: string
  titleEn: string | null
  subtitle: string | null
  subtitleEn: string | null
  url: string | null
  imageUrl: string | null
}

type ParsedMomentInput = {
  body: string
  bodyEn: string | null
  images: MomentImage[]
  visibility: string
  attachment: ParsedAttachment | null
}

function databaseUnavailable() {
  return NextResponse.json({ error: '片刻服务尚未配置数据库。' }, { status: 503 })
}

function isValidUuid(id: unknown): id is string {
  return typeof id === 'string' && uuidPattern.test(id)
}

function formatMomentRow(row: Record<string, unknown>) {
  return {
    ...row,
    images: normalizeMomentImages(row.images),
  }
}

function parseMomentInput(
  payload: Record<string, unknown>
): { data: ParsedMomentInput } | { error: NextResponse } {
  const body = typeof payload.body === 'string' ? payload.body.trim() : ''
  const bodyEn = typeof payload.bodyEn === 'string' ? payload.bodyEn.trim() : ''
  if (body.length > 3000) {
    return { error: NextResponse.json({ error: '正文最多 3000 个字符。' }, { status: 400 }) }
  }
  if (bodyEn.length > 3000) {
    return { error: NextResponse.json({ error: '英文正文最多 3000 个字符。' }, { status: 400 }) }
  }

  const images: MomentImage[] = []
  if (payload.images !== undefined && payload.images !== null) {
    if (!Array.isArray(payload.images)) {
      return { error: NextResponse.json({ error: '配图格式不正确。' }, { status: 400 }) }
    }
    if (payload.images.length > MAX_MOMENT_IMAGES) {
      return {
        error: NextResponse.json(
          { error: `最多添加 ${MAX_MOMENT_IMAGES} 张配图。` },
          { status: 400 }
        ),
      }
    }
    for (const item of payload.images) {
      let rawUrl: unknown
      let rawAlt: unknown
      if (typeof item === 'string') {
        rawUrl = item
      } else if (isPlainObject(item)) {
        rawUrl = item.url
        rawAlt = item.alt
      } else {
        return { error: NextResponse.json({ error: '配图格式不正确。' }, { status: 400 }) }
      }

      const cleanImageUrl = safeHttpUrl(rawUrl)
      if (!cleanImageUrl) {
        return {
          error: NextResponse.json(
            { error: '配图地址必须是有效的 HTTP 或 HTTPS 地址。' },
            { status: 400 }
          ),
        }
      }
      if (rawAlt !== undefined && rawAlt !== null && typeof rawAlt !== 'string') {
        return { error: NextResponse.json({ error: '图片说明格式不正确。' }, { status: 400 }) }
      }
      const alt = typeof rawAlt === 'string' ? rawAlt.trim() : ''
      if (alt.length > 200) {
        return { error: NextResponse.json({ error: '图片说明最多 200 个字符。' }, { status: 400 }) }
      }
      images.push(alt ? { url: cleanImageUrl, alt } : { url: cleanImageUrl })
    }
  }

  let attachment: ParsedAttachment | null = null

  if (payload.attachment !== undefined && payload.attachment !== null) {
    if (!isPlainObject(payload.attachment)) {
      return { error: NextResponse.json({ error: '分享卡片格式不正确。' }, { status: 400 }) }
    }

    const { type, title, titleEn, subtitle, subtitleEn, url, imageUrl } = payload.attachment
    if (typeof type !== 'string' || !attachmentTypes.has(type)) {
      return { error: NextResponse.json({ error: '请选择有效的卡片类型。' }, { status: 400 }) }
    }

    const normalizedTitle = typeof title === 'string' ? title.trim() : ''
    const normalizedTitleEn = typeof titleEn === 'string' ? titleEn.trim() : ''
    const rawUrl = typeof url === 'string' ? url.trim() : ''
    const rawImageUrl = typeof imageUrl === 'string' ? imageUrl.trim() : ''

    const cleanUrl = rawUrl ? safeHttpUrl(rawUrl) : null
    const cleanImageUrl = rawImageUrl ? safeHttpUrl(rawImageUrl) : null
    if ((rawUrl && !cleanUrl) || (rawImageUrl && !cleanImageUrl)) {
      return {
        error: NextResponse.json(
          { error: '链接和封面必须是有效的 HTTP 或 HTTPS 地址。' },
          { status: 400 }
        ),
      }
    }

    // If user pasted a URL into title and left url blank, promote it so the card is clickable.
    const inferredUrl =
      cleanUrl ??
      (normalizedTitle ? parseHttpUrl(normalizedTitle) : null) ??
      (normalizedTitleEn ? parseHttpUrl(normalizedTitleEn) : null)

    const resolvedTitle =
      normalizedTitle ||
      normalizedTitleEn ||
      (inferredUrl ? fallbackAttachmentTitle(inferredUrl) : '')

    if (!resolvedTitle) {
      return {
        error: NextResponse.json({ error: '请填写卡片标题或跳转链接。' }, { status: 400 }),
      }
    }
    if (normalizedTitle.length > 160 || normalizedTitleEn.length > 160) {
      return {
        error: NextResponse.json({ error: '卡片标题最多 160 个字符。' }, { status: 400 }),
      }
    }
    if (subtitle !== undefined && subtitle !== null && typeof subtitle !== 'string') {
      return { error: NextResponse.json({ error: '卡片说明格式不正确。' }, { status: 400 }) }
    }
    if (titleEn !== undefined && titleEn !== null && typeof titleEn !== 'string') {
      return { error: NextResponse.json({ error: '英文卡片标题格式不正确。' }, { status: 400 }) }
    }
    if (typeof subtitle === 'string' && subtitle.trim().length > 240) {
      return { error: NextResponse.json({ error: '卡片说明最多 240 个字符。' }, { status: 400 }) }
    }
    if (subtitleEn !== undefined && subtitleEn !== null && typeof subtitleEn !== 'string') {
      return { error: NextResponse.json({ error: '英文卡片说明格式不正确。' }, { status: 400 }) }
    }
    if (typeof subtitleEn === 'string' && subtitleEn.trim().length > 240) {
      return {
        error: NextResponse.json({ error: '英文卡片说明最多 240 个字符。' }, { status: 400 }),
      }
    }

    attachment = {
      type,
      title: resolvedTitle,
      titleEn: normalizedTitleEn || null,
      subtitle: typeof subtitle === 'string' ? subtitle.trim() || null : null,
      subtitleEn: typeof subtitleEn === 'string' ? subtitleEn.trim() || null : null,
      url: inferredUrl,
      imageUrl: cleanImageUrl,
    }
  }

  if (!body && !bodyEn && images.length === 0 && !attachment) {
    return {
      error: NextResponse.json(
        { error: '写点正文、配张图片或添加一张分享卡片。' },
        { status: 400 }
      ),
    }
  }

  const visibility = payload.visibility
  if (typeof visibility !== 'string' || !visibilityValues.has(visibility)) {
    return { error: NextResponse.json({ error: '请确认片刻的可见范围。' }, { status: 400 }) }
  }

  return { data: { body, bodyEn: bodyEn || null, images, visibility, attachment } }
}

async function enrichMomentInput(data: ParsedMomentInput): Promise<ParsedMomentInput> {
  const enrichedImages = await Promise.all(
    data.images.map(async (item) => {
      try {
        const resolved = await resolveImageUrlCandidate(item.url)
        return resolved !== item.url ? { ...item, url: resolved } : item
      } catch {
        return item
      }
    })
  )

  let attachment = data.attachment
  if (attachment) {
    let imageUrl = attachment.imageUrl
    if (imageUrl && parseTwitterStatusUrl(imageUrl)) {
      try {
        const resolved = await resolveImageUrlCandidate(imageUrl)
        if (resolved && resolved !== imageUrl) imageUrl = resolved
      } catch {
        // Keep original candidate
      }
    }

    const titleIsRawUrl = Boolean(parseHttpUrl(attachment.title))
    const needsEnrich =
      Boolean(attachment.url) && (titleIsRawUrl || !imageUrl || !attachment.subtitle)

    if (attachment.url && needsEnrich) {
      try {
        const { preview } = await fetchLinkPreview(attachment.url)
        attachment = {
          ...attachment,
          title: titleIsRawUrl && preview.title ? preview.title : attachment.title,
          subtitle: attachment.subtitle || preview.subtitle || null,
          imageUrl: imageUrl || preview.imageUrl || null,
        }
      } catch {
        attachment = { ...attachment, imageUrl }
      }
    } else if (imageUrl !== attachment.imageUrl) {
      attachment = { ...attachment, imageUrl }
    }
  }

  return { ...data, images: enrichedImages, attachment }
}

export async function GET(request: Request) {
  const owner = new URL(request.url).searchParams.get('scope') === 'owner'
  if (owner) {
    const error = await requireAdmin()
    if (error) return error
  }
  if (!database) return databaseUnavailable()
  try {
    const rows = await database`
      SELECT id::text, body, body_en, images, attachment_type, attachment_title, attachment_title_en,
             attachment_subtitle, attachment_subtitle_en,
             attachment_url, attachment_image_url, visibility, created_at
      FROM moments
      WHERE visibility = 'public' OR ${owner}::boolean
      ORDER BY created_at DESC, id DESC
      LIMIT 100
    `
    return NextResponse.json(
      { moments: rows.map((row) => formatMomentRow(row as Record<string, unknown>)) },
      { headers: { 'Cache-Control': 'private, no-store' } }
    )
  } catch {
    return NextResponse.json({ error: '暂时无法读取片刻。' }, { status: 503 })
  }
}

export async function POST(request: Request) {
  const error = await requireAdmin()
  if (error) return error
  if (!isSameOrigin(request)) return new NextResponse(null, { status: 403 })
  if (!database) return databaseUnavailable()

  let payload: Record<string, unknown>
  try {
    const parsed = await request.json()
    if (!isPlainObject(parsed)) {
      return NextResponse.json({ error: '片刻内容格式不正确。' }, { status: 400 })
    }
    payload = parsed
  } catch {
    return NextResponse.json({ error: '片刻内容格式不正确。' }, { status: 400 })
  }

  const parsedInput = parseMomentInput(payload)
  if ('error' in parsedInput) return parsedInput.error
  const { body, bodyEn, images, visibility, attachment } = await enrichMomentInput(parsedInput.data)
  const imagesJson = JSON.stringify(images)

  try {
    const [moment] = await database`
      INSERT INTO moments (
        body,
        body_en,
        images,
        attachment_type,
        attachment_title,
        attachment_title_en,
        attachment_subtitle,
        attachment_subtitle_en,
        attachment_url,
        attachment_image_url,
        visibility
      )
      VALUES (
        ${body},
        ${bodyEn},
        ${imagesJson}::jsonb,
        ${attachment?.type ?? null},
        ${attachment?.title ?? null},
        ${attachment?.titleEn ?? null},
        ${attachment?.subtitle ?? null},
        ${attachment?.subtitleEn ?? null},
        ${attachment?.url ?? null},
        ${attachment?.imageUrl ?? null},
        ${visibility}
      )
      RETURNING
        id::text,
        body,
        body_en,
        images,
        attachment_type,
        attachment_title,
        attachment_title_en,
        attachment_subtitle,
        attachment_subtitle_en,
        attachment_url,
        attachment_image_url,
        visibility,
        created_at::text
    `
    revalidatePath('/moments')
    revalidatePath('/en/moments')
    return NextResponse.json(
      { moment: formatMomentRow(moment as Record<string, unknown>) },
      { status: 201 }
    )
  } catch {
    return NextResponse.json({ error: '保存失败，请稍后重试。' }, { status: 503 })
  }
}

export async function PATCH(request: Request) {
  const error = await requireAdmin()
  if (error) return error
  if (!isSameOrigin(request)) return new NextResponse(null, { status: 403 })
  if (!database) return databaseUnavailable()

  let payload: Record<string, unknown>
  try {
    const parsed = await request.json()
    if (!isPlainObject(parsed)) {
      return NextResponse.json({ error: '片刻内容格式不正确。' }, { status: 400 })
    }
    payload = parsed
  } catch {
    return NextResponse.json({ error: '片刻内容格式不正确。' }, { status: 400 })
  }

  const id = payload.id ?? new URL(request.url).searchParams.get('id')
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: '片刻编号不正确。' }, { status: 400 })
  }

  const parsedInput = parseMomentInput(payload)
  if ('error' in parsedInput) return parsedInput.error
  const { body, bodyEn, images, visibility, attachment } = await enrichMomentInput(parsedInput.data)
  const imagesJson = JSON.stringify(images)

  try {
    const updated = await database`
      UPDATE moments
      SET
        body = ${body},
        body_en = ${bodyEn},
        images = ${imagesJson}::jsonb,
        attachment_type = ${attachment?.type ?? null},
        attachment_title = ${attachment?.title ?? null},
        attachment_title_en = ${attachment?.titleEn ?? null},
        attachment_subtitle = ${attachment?.subtitle ?? null},
        attachment_subtitle_en = ${attachment?.subtitleEn ?? null},
        attachment_url = ${attachment?.url ?? null},
        attachment_image_url = ${attachment?.imageUrl ?? null},
        visibility = ${visibility}
      WHERE id = ${id}::uuid
      RETURNING
        id::text,
        body,
        body_en,
        images,
        attachment_type,
        attachment_title,
        attachment_title_en,
        attachment_subtitle,
        attachment_subtitle_en,
        attachment_url,
        attachment_image_url,
        visibility,
        created_at::text
    `
    if (!updated.length) {
      return NextResponse.json({ error: '这条片刻已经不存在。' }, { status: 404 })
    }
    revalidatePath('/moments')
    revalidatePath('/en/moments')
    return NextResponse.json({
      moment: formatMomentRow(updated[0] as Record<string, unknown>),
    })
  } catch {
    return NextResponse.json({ error: '更新失败，请稍后重试。' }, { status: 503 })
  }
}

export async function DELETE(request: Request) {
  const error = await requireAdmin()
  if (error) return error
  if (!isSameOrigin(request)) return new NextResponse(null, { status: 403 })
  if (!database) return databaseUnavailable()

  const id = new URL(request.url).searchParams.get('id')
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: '片刻编号不正确。' }, { status: 400 })
  }

  try {
    const deleted = await database`
      DELETE FROM moments
      WHERE id = ${id}::uuid
      RETURNING id::text
    `
    if (!deleted.length) {
      return NextResponse.json({ error: '这条片刻已经不存在。' }, { status: 404 })
    }
    revalidatePath('/moments')
    revalidatePath('/en/moments')
    return NextResponse.json({ deleted: true })
  } catch {
    return NextResponse.json({ error: '删除失败，请稍后重试。' }, { status: 503 })
  }
}
