import siteMetadata from '@/data/siteMetadata'

export const OAUTH_STATE_COOKIE = 'allen_github_oauth_state'
const callbackPaths = ['/api/auth/callback/github', '/api/auth/github/callback']

function setting(value: string | undefined) {
  const text = value?.trim() ?? ''
  if (text.length >= 2 && (text[0] === '"' || text[0] === "'") && text.at(-1) === text[0]) {
    return text.slice(1, -1).trim()
  }
  return text
}

export function ownerId() {
  const configured = setting(process.env.GITHUB_ADMIN_ID)
  if (configured === 'kkkano') return '74480939'
  return /^\d+$/.test(configured) ? configured : null
}

export function githubConfig(request: Request) {
  const clientId = setting(process.env.GITHUB_CLIENT_ID) || setting(process.env.AUTH_GITHUB_ID)
  const clientSecret =
    setting(process.env.GITHUB_CLIENT_SECRET) || setting(process.env.AUTH_GITHUB_SECRET)
  const adminId = ownerId()
  if (!clientId && !clientSecret) return { error: 'oauth' } as const
  if (!clientId) return { error: 'client' } as const
  if (!clientSecret) return { error: 'secret' } as const
  if (!adminId) return { error: 'owner' } as const

  const { origin, hostname, protocol } = new URL(request.url)
  const local = hostname === '127.0.0.1' || hostname === 'localhost'
  if (!local && origin !== new URL(siteMetadata.siteUrl).origin) return { error: 'domain' } as const
  const configured = setting(process.env.GITHUB_CALLBACK_URL).replace(/\/$/, '')
  // A stale or local override must never change the origin of the GitHub redirect.
  const callback =
    callbackPaths.find((path) => configured === path || configured === origin + path) ??
    callbackPaths[0]
  return {
    clientId,
    clientSecret,
    adminId,
    redirectUri: origin + callback,
    stateCookie: {
      httpOnly: true,
      sameSite: 'lax' as const,
      path: callback,
      secure: protocol === 'https:',
      maxAge: 600,
    },
  }
}
