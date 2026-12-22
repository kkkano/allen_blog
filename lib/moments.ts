export type AttachmentType = 'film' | 'music' | 'book' | 'link'
export type MomentVisibility = 'public' | 'private'

export type MomentImage = {
  url: string
  alt?: string
}

export type Moment = {
  id: string
  body: string
  body_en: string | null
  images: MomentImage[]
  attachment_type: AttachmentType | null
  attachment_title: string | null
  attachment_title_en: string | null
  attachment_subtitle: string | null
  attachment_subtitle_en: string | null
  attachment_url: string | null
  attachment_image_url: string | null
  visibility: MomentVisibility
  created_at: string
}

export const MAX_MOMENT_IMAGES = 9

export function parseHttpUrl(value: string | null | undefined): string | null {
  if (!value) return null
  const trimmed = value.trim()
  if (!trimmed || trimmed.length > 2048 || /\s/.test(trimmed)) return null
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null
    const authority = parsed.href.slice(parsed.protocol.length + 2).split('/')[0]
    if (authority.includes('@')) return null
    return parsed.toString()
  } catch {
    return null
  }
}

export function normalizeMomentImages(value: unknown): MomentImage[] {
  let raw = value
  if (typeof raw === 'string') {
    try {
      raw = JSON.parse(raw)
    } catch {
      return []
    }
  }
  if (!Array.isArray(raw)) return []

  const images: MomentImage[] = []
  for (const item of raw) {
    if (images.length >= MAX_MOMENT_IMAGES) break
    if (typeof item === 'string') {
      const url = parseHttpUrl(item)
      if (url) images.push({ url })
      continue
    }
    if (typeof item === 'object' && item !== null && 'url' in item) {
      const url = parseHttpUrl(typeof item.url === 'string' ? item.url : null)
      if (!url) continue
      const alt = 'alt' in item && typeof item.alt === 'string' ? item.alt.trim().slice(0, 200) : ''
      images.push(alt ? { url, alt } : { url })
    }
  }
  return images
}

export function resolveAttachmentUrl(
  attachmentUrl: string | null | undefined,
  attachmentTitle: string | null | undefined,
  attachmentTitleEn?: string | null | undefined
): string | null {
  return (
    parseHttpUrl(attachmentUrl) ?? parseHttpUrl(attachmentTitle) ?? parseHttpUrl(attachmentTitleEn)
  )
}

export function fallbackAttachmentTitle(url: string): string {
  try {
    const parsed = new URL(url)
    const path = parsed.pathname === '/' ? '' : parsed.pathname
    const clean = `${parsed.hostname.replace(/^www\./, '')}${path}`
    return clean.slice(0, 160)
  } catch {
    return url.slice(0, 160)
  }
}
