import { requireAdmin } from '@/lib/adminAuth'
import { fetchLinkPreview } from '@/lib/linkPreview'
import { fallbackAttachmentTitle } from '@/lib/moments'
import { isPlainObject, isSameOrigin, safeHttpUrl } from '@/lib/requestValidation'
import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  const error = await requireAdmin()
  if (error) return error
  if (!isSameOrigin(request)) return new NextResponse(null, { status: 403 })

  let payload: Record<string, unknown>
  try {
    const parsed = await request.json()
    if (!isPlainObject(parsed)) {
      return NextResponse.json({ error: '请求格式不正确。' }, { status: 400 })
    }
    payload = parsed
  } catch {
    return NextResponse.json({ error: '请求格式不正确。' }, { status: 400 })
  }

  const cleanUrl = safeHttpUrl(payload.url)
  if (!cleanUrl) {
    return NextResponse.json({ error: '请输入有效的 HTTP 或 HTTPS 链接。' }, { status: 400 })
  }

  try {
    const result = await fetchLinkPreview(cleanUrl)
    return NextResponse.json(result, { headers: { 'Cache-Control': 'private, no-store' } })
  } catch (err) {
    if (err instanceof Error && err.message === 'BLOCKED_HOST') {
      return NextResponse.json({ error: '不支持解析内网或本地地址。' }, { status: 400 })
    }
    return NextResponse.json(
      {
        preview: {
          url: cleanUrl,
          title: fallbackAttachmentTitle(cleanUrl),
          subtitle: new URL(cleanUrl).hostname.replace(/^www\./, ''),
          imageUrl: null,
          siteName: null,
        },
        partial: true,
        message: '目标页面暂时无法读取封面，已按链接填充默认标题。',
      },
      { headers: { 'Cache-Control': 'private, no-store' } }
    )
  }
}
