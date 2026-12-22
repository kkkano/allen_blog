import { lookup } from 'node:dns/promises'
import { isIP } from 'node:net'
import { requireAdmin } from '@/lib/adminAuth'
import { fallbackAttachmentTitle } from '@/lib/moments'
import { isPlainObject, isSameOrigin, safeHttpUrl } from '@/lib/requestValidation'
import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

const MAX_REDIRECTS = 4
const MAX_HTML_BYTES = 256 * 1024
const FETCH_TIMEOUT_MS = 6000
const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

type LinkPreview = {
  url: string
  title: string
  subtitle: string | null
  imageUrl: string | null
  siteName: string | null
}

function isPrivateIpv4(ip: string): boolean {
  const parts = ip.split('.').map(Number)
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) return true
  const [a, b] = parts
  if (a === 0 || a === 10 || a === 127) return true
  if (a === 169 && b === 254) return true
  if (a === 172 && b >= 16 && b <= 31) return true
  if (a === 192 && b === 168) return true
  if (a === 100 && b >= 64 && b <= 127) return true
  if (a >= 224) return true
  return false
}

function isPrivateIp(address: string): boolean {
  const normalized = address.toLowerCase().trim()
  const ipVersion = isIP(normalized)
  if (ipVersion === 4) return isPrivateIpv4(normalized)
  if (ipVersion === 6) {
    if (normalized === '::' || normalized === '::1') return true
    if (normalized.startsWith('::ffff:')) {
      const mapped = normalized.slice(7)
      return isIP(mapped) === 4 ? isPrivateIpv4(mapped) : true
    }
    const firstHextet = Number.parseInt(normalized.split(':')[0] || '0', 16)
    if (Number.isNaN(firstHextet)) return true
    // fc00::/7 (unique local), fe80::/10 (link-local), ff00::/8 (multicast)
    if ((firstHextet & 0xfe00) === 0xfc00) return true
    if ((firstHextet & 0xffc0) === 0xfe80) return true
    if ((firstHextet & 0xff00) === 0xff00) return true
    return false
  }
  return true
}

async function assertPublicHost(urlString: string): Promise<void> {
  const parsed = new URL(urlString)
  const hostname = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '')
  if (
    !hostname ||
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal')
  ) {
    throw new Error('BLOCKED_HOST')
  }

  if (isIP(hostname)) {
    if (isPrivateIp(hostname)) throw new Error('BLOCKED_HOST')
    return
  }

  const records = await lookup(hostname, { all: true })
  if (!records.length || records.some((record) => isPrivateIp(record.address))) {
    throw new Error('BLOCKED_HOST')
  }
}

async function fetchWithSsrfGuard(
  initialUrl: string,
  headers: Record<string, string>
): Promise<{ response: Response; finalUrl: string }> {
  let currentUrl = initialUrl
  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    const clean = safeHttpUrl(currentUrl)
    if (!clean) throw new Error('INVALID_URL')
    await assertPublicHost(clean)

    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS)
    let response: Response
    try {
      response = await fetch(clean, {
        headers,
        redirect: 'manual',
        signal: controller.signal,
      })
    } finally {
      clearTimeout(timer)
    }

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location')
      if (!location || hop === MAX_REDIRECTS) {
        return { response, finalUrl: clean }
      }
      currentUrl = new URL(location, clean).toString()
      continue
    }

    return { response, finalUrl: clean }
  }
  throw new Error('TOO_MANY_REDIRECTS')
}

async function readHeadHtml(response: Response): Promise<string> {
  const reader = response.body?.getReader()
  if (!reader) return (await response.text()).slice(0, MAX_HTML_BYTES)

  const decoder = new TextDecoder('utf-8')
  let totalBytes = 0
  let html = ''
  try {
    while (totalBytes < MAX_HTML_BYTES) {
      const { value, done } = await reader.read()
      if (done) break
      totalBytes += value.byteLength
      html += decoder.decode(value, { stream: true })
      if (/<\/head>/i.test(html)) break
    }
    html += decoder.decode()
  } finally {
    reader.cancel().catch(() => {})
  }
  return html
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&nbsp;/gi, ' ')
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => {
      const code = Number.parseInt(hex, 16)
      return Number.isNaN(code) ? '' : String.fromCodePoint(code)
    })
    .replace(/&#(\d+);/g, (_, dec: string) => {
      const code = Number.parseInt(dec, 10)
      return Number.isNaN(code) ? '' : String.fromCodePoint(code)
    })
}

function cleanText(value: string | null | undefined, maxLength: number): string {
  if (!value) return ''
  return decodeHtmlEntities(value).replace(/\s+/g, ' ').trim().slice(0, maxLength)
}

function parseAttributes(tag: string): Record<string, string> {
  const attrs: Record<string, string> = {}
  const pattern = /([a-zA-Z0-9_:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g
  let match: RegExpExecArray | null
  while ((match = pattern.exec(tag)) !== null) {
    const key = match[1].toLowerCase()
    const val = match[2] ?? match[3] ?? match[4] ?? ''
    attrs[key] = val
  }
  return attrs
}

function resolveRelativeUrl(candidate: string | undefined, baseUrl: string): string | null {
  if (!candidate) return null
  const decoded = decodeHtmlEntities(candidate).trim()
  if (!decoded || decoded.startsWith('data:')) return null
  try {
    return safeHttpUrl(new URL(decoded, baseUrl).toString())
  } catch {
    return null
  }
}

function parseHtmlMetadata(html: string, finalUrl: string): LinkPreview {
  const metaMap = new Map<string, string>()
  const metaTags = html.match(/<meta\b[^>]*>/gi) ?? []
  for (const tag of metaTags) {
    const attrs = parseAttributes(tag)
    const key = (attrs.property || attrs.name || attrs.itemprop || '').toLowerCase().trim()
    const content = attrs.content?.trim()
    if (key && content && !metaMap.has(key)) {
      metaMap.set(key, content)
    }
  }

  let iconCandidate: string | undefined
  const linkTags = html.match(/<link\b[^>]*>/gi) ?? []
  for (const tag of linkTags) {
    const attrs = parseAttributes(tag)
    const rel = (attrs.rel || '').toLowerCase()
    if (!attrs.href) continue
    if (rel.includes('apple-touch-icon')) {
      iconCandidate = attrs.href
      break
    }
    if (!iconCandidate && rel.split(/\s+/).includes('icon')) {
      iconCandidate = attrs.href
    }
  }

  const titleMatch = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)
  const rawTitle =
    metaMap.get('og:title') ||
    metaMap.get('twitter:title') ||
    titleMatch?.[1] ||
    fallbackAttachmentTitle(finalUrl)

  const siteName = cleanText(metaMap.get('og:site_name'), 80) || null
  const rawDesc =
    metaMap.get('og:description') ||
    metaMap.get('twitter:description') ||
    metaMap.get('description') ||
    ''

  const rawImage =
    metaMap.get('og:image:secure_url') ||
    metaMap.get('og:image') ||
    metaMap.get('twitter:image') ||
    metaMap.get('twitter:image:src') ||
    metaMap.get('image') ||
    iconCandidate

  const title = cleanText(rawTitle, 160) || fallbackAttachmentTitle(finalUrl)
  const description = cleanText(rawDesc, 240)
  const host = new URL(finalUrl).hostname.replace(/^www\./, '')
  const subtitle = description || siteName || host || null
  const imageUrl = resolveRelativeUrl(rawImage, finalUrl)

  return {
    url: finalUrl,
    title,
    subtitle: subtitle ? subtitle.slice(0, 240) : null,
    imageUrl,
    siteName,
  }
}

function parseTwitterStatusUrl(urlString: string): { user: string; id: string } | null {
  try {
    const parsed = new URL(urlString)
    const host = parsed.hostname.toLowerCase().replace(/^(www|mobile)\./, '')
    if (host !== 'x.com' && host !== 'twitter.com') return null
    const match = parsed.pathname.match(/^\/([A-Za-z0-9_]{1,32})\/status(?:es)?\/(\d+)/)
    if (!match) return null
    return { user: match[1], id: match[2] }
  } catch {
    return null
  }
}

async function fetchTwitterPreview(
  originalUrl: string,
  user: string,
  id: string
): Promise<LinkPreview | null> {
  // Primary: api.fxtwitter.com provides tweet text, author metadata, and media thumbnails
  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS)
    const response = await fetch(`https://api.fxtwitter.com/${user}/status/${id}`, {
      headers: {
        'User-Agent': 'AllenBlogPreview/1.0 (+https://allenblog.icu)',
        Accept: 'application/json',
      },
      signal: controller.signal,
    }).finally(() => clearTimeout(timer))

    if (response.ok) {
      const data = (await response.json()) as {
        tweet?: {
          text?: string
          author?: { name?: string; screen_name?: string; avatar_url?: string }
          media?: {
            photos?: Array<{ url?: string }>
            videos?: Array<{ thumbnail_url?: string }>
            external?: { thumbnail_url?: string }
            mosaic?: { formats?: { jpeg?: string; webp?: string } }
          }
          quote?: {
            media?: {
              photos?: Array<{ url?: string }>
              videos?: Array<{ thumbnail_url?: string }>
            }
          }
        }
      }
      const tweet = data.tweet
      if (tweet) {
        const authorName = tweet.author?.name?.trim() || user
        const screenName = tweet.author?.screen_name?.trim() || user
        const rawText = (tweet.text || '').replace(/\s+/g, ' ').trim()
        const title = (rawText || `${authorName} on X`).slice(0, 160)
        const subtitle = `${authorName} (@${screenName}) · X`.slice(0, 240)
        const candidateImage =
          tweet.media?.photos?.[0]?.url ||
          tweet.media?.videos?.[0]?.thumbnail_url ||
          tweet.media?.external?.thumbnail_url ||
          tweet.media?.mosaic?.formats?.webp ||
          tweet.media?.mosaic?.formats?.jpeg ||
          tweet.quote?.media?.photos?.[0]?.url ||
          tweet.quote?.media?.videos?.[0]?.thumbnail_url ||
          tweet.author?.avatar_url
        return {
          url: originalUrl,
          title,
          subtitle,
          imageUrl: safeHttpUrl(candidateImage),
          siteName: 'X',
        }
      }
    }
  } catch {
    // Fall through to oEmbed fallback
  }

  // Fallback: official Twitter oEmbed (no image, but reliable author + text)
  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS)
    const oembedUrl = `https://publish.twitter.com/oembed?url=${encodeURIComponent(
      `https://twitter.com/${user}/status/${id}`
    )}&omit_script=true`
    const response = await fetch(oembedUrl, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    }).finally(() => clearTimeout(timer))

    if (response.ok) {
      const data = (await response.json()) as { author_name?: string; html?: string }
      const pMatch = data.html?.match(/<p[^>]*>([\s\S]*?)<\/p>/i)
      const strippedText = pMatch ? pMatch[1].replace(/<[^>]+>/g, ' ') : ''
      const text = cleanText(strippedText, 160)
      const author = cleanText(data.author_name, 80) || user
      return {
        url: originalUrl,
        title: text || `${author} on X`,
        subtitle: `${author} (@${user}) · X`.slice(0, 240),
        imageUrl: null,
        siteName: 'X',
      }
    }
  } catch {
    // Give up and let caller fall back
  }

  return null
}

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

  const twitterStatus = parseTwitterStatusUrl(cleanUrl)
  if (twitterStatus) {
    const preview = await fetchTwitterPreview(cleanUrl, twitterStatus.user, twitterStatus.id)
    if (preview) {
      return NextResponse.json({ preview }, { headers: { 'Cache-Control': 'private, no-store' } })
    }
  }

  try {
    const { response, finalUrl } = await fetchWithSsrfGuard(cleanUrl, {
      'User-Agent': BROWSER_UA,
      Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
    })

    if (!response.ok) {
      return NextResponse.json(
        {
          preview: {
            url: finalUrl,
            title: fallbackAttachmentTitle(finalUrl),
            subtitle: new URL(finalUrl).hostname.replace(/^www\./, ''),
            imageUrl: null,
            siteName: null,
          },
          partial: true,
          message: `目标站点返回 ${response.status}，已按链接填充默认标题，可手动补充封面。`,
        },
        { headers: { 'Cache-Control': 'private, no-store' } }
      )
    }

    const contentType = (response.headers.get('content-type') || '').toLowerCase()
    if (contentType.startsWith('image/')) {
      return NextResponse.json(
        {
          preview: {
            url: finalUrl,
            title: fallbackAttachmentTitle(finalUrl),
            subtitle: new URL(finalUrl).hostname.replace(/^www\./, ''),
            imageUrl: finalUrl,
            siteName: null,
          },
        },
        { headers: { 'Cache-Control': 'private, no-store' } }
      )
    }

    if (!contentType.includes('text/html') && !contentType.includes('application/xhtml')) {
      return NextResponse.json(
        {
          preview: {
            url: finalUrl,
            title: fallbackAttachmentTitle(finalUrl),
            subtitle: new URL(finalUrl).hostname.replace(/^www\./, ''),
            imageUrl: null,
            siteName: null,
          },
          partial: true,
          message: '该链接不是网页，已自动填入基础信息。',
        },
        { headers: { 'Cache-Control': 'private, no-store' } }
      )
    }

    const html = await readHeadHtml(response)
    const preview = parseHtmlMetadata(html, finalUrl)
    return NextResponse.json({ preview }, { headers: { 'Cache-Control': 'private, no-store' } })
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
