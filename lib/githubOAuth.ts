import siteMetadata from '@/data/siteMetadata'

export const OAUTH_STATE_COOKIE = 'allen_github_oauth_state'
const callbackPaths = ['/api/auth/callback/github', '/api/auth/github/callback']

export function githubConfig(request: Request) {
  const clientId = process.env.GITHUB_CLIENT_ID?.trim()
  const clientSecret = process.env.GITHUB_CLIENT_SECRET?.trim()
  const adminId = process.env.GITHUB_ADMIN_ID?.trim()
  if (!clientId || !clientSecret || !adminId || !/^\d+$/.test(adminId)) return null

  const { origin, hostname, protocol } = new URL(request.url)
  const local = hostname === '127.0.0.1' || hostname === 'localhost'
  if (!local && origin !== new URL(siteMetadata.siteUrl).origin) return null
  const configured = process.env.GITHUB_CALLBACK_URL?.trim()
  const callback = callbackPaths.find((path) => !configured || configured === origin + path)
  if (!callback) return null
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
