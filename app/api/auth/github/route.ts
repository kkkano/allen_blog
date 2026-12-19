import { createHash, randomBytes } from 'node:crypto'
import { NextResponse } from 'next/server'
import { githubConfig, OAUTH_STATE_COOKIE } from '@/lib/githubOAuth'
import { database } from '@/lib/db'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const config = githubConfig(request)
  if ('error' in config || !database) {
    const error = 'error' in config ? config.error : 'storage'
    return NextResponse.redirect(new URL(`/studio?error=${error}`, request.url))
  }

  const state = randomBytes(32).toString('base64url')
  const verifier = randomBytes(32).toString('base64url')
  const authorizeUrl = new URL('https://github.com/login/oauth/authorize')
  authorizeUrl.search = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    state,
    scope: 'read:user',
    code_challenge: createHash('sha256').update(verifier).digest('base64url'),
    code_challenge_method: 'S256',
  }).toString()
  const response = NextResponse.redirect(authorizeUrl)
  response.headers.set('Cache-Control', 'no-store')
  response.cookies.set(OAUTH_STATE_COOKIE, `${state}.${verifier}`, config.stateCookie)
  return response
}
