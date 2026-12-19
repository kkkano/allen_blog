import { createAdminSession, ADMIN_SESSION_COOKIE, adminSessionOptions } from '@/lib/adminAuth'
import { githubConfig, OAUTH_STATE_COOKIE } from '@/lib/githubOAuth'
import { NextRequest, NextResponse } from 'next/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const config = githubConfig(request)
  const { origin, pathname, searchParams } = request.nextUrl
  if ('error' in config || origin + pathname !== config.redirectUri) {
    const error = 'error' in config ? config.error : 'callback'
    return NextResponse.redirect(new URL(`/studio?error=${error}`, request.url))
  }
  const { clientId, clientSecret, adminId, redirectUri, stateCookie } = config
  function finish(error?: string) {
    const destination = new URL('/studio', request.url)
    if (error) destination.searchParams.set('error', error)
    const response = NextResponse.redirect(destination)
    response.headers.set('Cache-Control', 'no-store')
    response.cookies.set(OAUTH_STATE_COOKIE, '', { ...stateCookie, maxAge: 0 })
    return response
  }

  const [state, verifier] = request.cookies.get(OAUTH_STATE_COOKIE)?.value.split('.') ?? []
  if (!state || !verifier || searchParams.get('state') !== state) return finish('state')
  if (searchParams.get('error') === 'access_denied') return finish('cancelled')
  const code = searchParams.get('code')
  if (!code || searchParams.has('error')) return finish('github')

  try {
    const tokenResponse = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        code,
        redirect_uri: redirectUri,
        code_verifier: verifier,
      }),
      cache: 'no-store',
      signal: AbortSignal.timeout(10000),
    })
    if (!tokenResponse.ok) return finish('github')
    const token = await tokenResponse.json()
    if (!token?.access_token || typeof token.access_token !== 'string') return finish('github')
    const userResponse = await fetch('https://api.github.com/user', {
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token.access_token}`,
        'User-Agent': "Allen's Blog",
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(10000),
    })
    if (!userResponse.ok) return finish('github')
    const user = await userResponse.json()
    if (String(user?.id) !== adminId) return finish('unauthorized')
  } catch {
    return finish('github')
  }

  try {
    const token = await createAdminSession(adminId)
    const response = finish()
    response.cookies.set(ADMIN_SESSION_COOKIE, token, adminSessionOptions(stateCookie.secure))
    return response
  } catch {
    return finish('storage')
  }
}
