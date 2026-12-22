import { getAdminSession } from '@/lib/adminAuth'
import { database } from '@/lib/db'
import { BROWSER_UA, fetchWithSsrfGuard, resolveImageUrlCandidate } from '@/lib/linkPreview'
import { safeHttpUrl } from '@/lib/requestValidation'
import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const MAX_COVER_BYTES = 6 * 1024 * 1024

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  if (!uuidPattern.test(id)) {
    return new NextResponse(null, { status: 400 })
  }
  if (!database) {
    return new NextResponse(null, { status: 503 })
  }

  let row: { attachment_image_url: string | null; visibility: string } | undefined
  try {
    const rows = await database`
      SELECT attachment_image_url, visibility
      FROM moments
      WHERE id = ${id}::uuid
      LIMIT 1
    `
    row = rows[0] as { attachment_image_url: string | null; visibility: string } | undefined
  } catch {
    return new NextResponse(null, { status: 503 })
  }

  if (!row || !row.attachment_image_url) {
    return new NextResponse(null, { status: 404 })
  }

  if (row.visibility !== 'public') {
    const session = await getAdminSession().catch(() => null)
    if (!session) return new NextResponse(null, { status: 404 })
  }

  const rawUrl = safeHttpUrl(row.attachment_image_url)
  if (!rawUrl) return new NextResponse(null, { status: 404 })

  try {
    const resolvedUrl = await resolveImageUrlCandidate(rawUrl)
    const { response } = await fetchWithSsrfGuard(
      resolvedUrl,
      {
        'User-Agent': BROWSER_UA,
        Accept: 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
      },
      8000
    )

    if (!response.ok) {
      return new NextResponse(null, { status: 502 })
    }

    const contentType = (response.headers.get('content-type') || '')
      .split(';')[0]
      .trim()
      .toLowerCase()
    if (!contentType.startsWith('image/') || contentType === 'image/svg+xml') {
      return new NextResponse(null, { status: 415 })
    }

    const contentLength = Number.parseInt(response.headers.get('content-length') || '0', 10)
    if (contentLength > MAX_COVER_BYTES) {
      return new NextResponse(null, { status: 413 })
    }

    const arrayBuffer = await response.arrayBuffer()
    if (arrayBuffer.byteLength === 0 || arrayBuffer.byteLength > MAX_COVER_BYTES) {
      return new NextResponse(null, { status: 413 })
    }

    const cacheControl =
      row.visibility === 'public'
        ? 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400'
        : 'private, max-age=3600'

    return new NextResponse(arrayBuffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': cacheControl,
        'X-Content-Type-Options': 'nosniff',
      },
    })
  } catch {
    return new NextResponse(null, { status: 502 })
  }
}
