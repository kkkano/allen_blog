export function isSameOrigin(request: Request) {
  return request.headers.get('origin') === new URL(request.url).origin
}

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function safeHttpUrl(value: unknown, maximumLength = 2048) {
  if (typeof value !== 'string' || value.length > maximumLength) return null

  try {
    const url = new URL(value.trim())
    const authority = url.href.slice(url.protocol.length + 2).split('/')[0]
    if ((url.protocol !== 'https:' && url.protocol !== 'http:') || authority.includes('@')) {
      return null
    }

    url.hash = ''
    return url.toString()
  } catch {
    return null
  }
}

export function safePath(value: unknown) {
  if (typeof value !== 'string' || value.length > 512) return '/'

  try {
    const url = new URL(value, 'https://allenblog.icu')
    if (url.origin !== 'https://allenblog.icu') return '/'
    return url.pathname.slice(0, 512)
  } catch {
    return '/'
  }
}

export function safeTarget(value: unknown) {
  if (typeof value !== 'string' || value.length > 2048) return null
  if (value.startsWith('button: ')) return value.slice(0, 110)
  const target = safeHttpUrl(value)
  if (!target) return null
  const url = new URL(target)
  return `${url.hostname}${url.pathname}`.slice(0, 512)
}
