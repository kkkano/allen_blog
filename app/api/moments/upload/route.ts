import { randomUUID } from 'node:crypto'
import { put } from '@vercel/blob'
import { requireAdmin } from '@/lib/adminAuth'
import { isSameOrigin } from '@/lib/requestValidation'
import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

// Stay safely under Vercel Serverless Function's 4.5 MB request body cap.
const MAX_IMAGE_BYTES = 4 * 1024 * 1024

type DetectedImageType = {
  ext: string
  contentType: string
}

function detectImageType(buffer: Buffer): DetectedImageType | null {
  if (buffer.length < 12) return null

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: 'jpg', contentType: 'image/jpeg' }
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { ext: 'png', contentType: 'image/png' }
  }
  // GIF: GIF87a / GIF89a
  if (
    buffer[0] === 0x47 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x38 &&
    (buffer[4] === 0x37 || buffer[4] === 0x39) &&
    buffer[5] === 0x61
  ) {
    return { ext: 'gif', contentType: 'image/gif' }
  }
  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { ext: 'webp', contentType: 'image/webp' }
  }
  // AVIF: ....ftypavif / ....ftypavis
  if (buffer.subarray(4, 8).toString('ascii') === 'ftyp') {
    const brand = buffer.subarray(8, 12).toString('ascii')
    if (brand === 'avif' || brand === 'avis') {
      return { ext: 'avif', contentType: 'image/avif' }
    }
  }

  return null
}

export async function POST(request: Request) {
  const error = await requireAdmin()
  if (error) return error
  if (!isSameOrigin(request)) return new NextResponse(null, { status: 403 })

  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return NextResponse.json(
      {
        error:
          '尚未开启 Vercel Blob 图片存储。请在 Vercel 控制台 Storage 中创建并连接 Blob，或先使用下方「粘贴图片链接」添加图片。',
        code: 'BLOB_UNCONFIGURED',
      },
      { status: 503 }
    )
  }

  let formData: FormData
  try {
    formData = await request.formData()
  } catch {
    return NextResponse.json({ error: '图片上传格式不正确。' }, { status: 400 })
  }

  const file = formData.get('file')
  if (!(file instanceof File)) {
    return NextResponse.json({ error: '请选择要上传的图片文件。' }, { status: 400 })
  }
  if (file.size === 0) {
    return NextResponse.json({ error: '不能上传空文件。' }, { status: 400 })
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return NextResponse.json({ error: '单张图片超过 4 MB，请压缩后再上传。' }, { status: 413 })
  }

  const buffer = Buffer.from(await file.arrayBuffer())
  const detected = detectImageType(buffer)
  if (!detected) {
    return NextResponse.json(
      { error: '仅支持 JPG、PNG、WebP、GIF 或 AVIF 格式的图片。' },
      { status: 400 }
    )
  }

  const now = new Date()
  const yyyy = now.getUTCFullYear()
  const mm = String(now.getUTCMonth() + 1).padStart(2, '0')
  const pathname = `moments/${yyyy}/${mm}/${randomUUID()}.${detected.ext}`

  try {
    const blob = await put(pathname, buffer, {
      access: 'public',
      addRandomSuffix: true,
      contentType: detected.contentType,
      cacheControlMaxAge: 31536000,
    })
    return NextResponse.json({ url: blob.url }, { status: 201 })
  } catch {
    return NextResponse.json({ error: '图片上传失败，请稍后重试。' }, { status: 503 })
  }
}
