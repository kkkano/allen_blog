import { createHash, randomBytes } from 'node:crypto'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { database } from './db'

export const ADMIN_SESSION_COOKIE = 'allen_admin_session'
const lifetimeSeconds = 7 * 24 * 60 * 60

export function adminSessionOptions(secure: boolean) {
  return {
    httpOnly: true,
    secure,
    sameSite: 'lax' as const,
    path: '/',
    maxAge: lifetimeSeconds,
  }
}

function digest(token: string) {
  return createHash('sha256').update(token).digest('hex')
}

async function currentTokenHash() {
  const token = (await cookies()).get(ADMIN_SESSION_COOKIE)?.value
  return token && /^[A-Za-z0-9_-]{43}$/.test(token) ? digest(token) : null
}

export async function createAdminSession(githubId: string) {
  if (!database || !githubId || githubId !== process.env.GITHUB_ADMIN_ID?.trim()) {
    throw new Error('Cannot start owner session')
  }
  const token = randomBytes(32).toString('base64url')
  const previous = await currentTokenHash()
  await database`
    WITH expired AS (
      DELETE FROM admin_sessions WHERE expires_at <= NOW() OR token_hash = ${previous}
    )
    INSERT INTO admin_sessions (token_hash, github_id, expires_at)
    VALUES (${digest(token)}, ${githubId}, NOW() + ${lifetimeSeconds} * INTERVAL '1 second')
  `
  return token
}

export async function getAdminSession() {
  const adminId = process.env.GITHUB_ADMIN_ID?.trim()
  const hash = await currentTokenHash()
  if (!database || !adminId || !hash) return null
  const [session] = await database`
    SELECT github_id FROM admin_sessions
    WHERE token_hash = ${hash} AND github_id = ${adminId} AND expires_at > NOW()
  `
  return session ?? null
}

export async function revokeAdminSession() {
  const hash = await currentTokenHash()
  if (!hash) return
  if (!database) throw new Error('Session storage unavailable')
  await database`DELETE FROM admin_sessions WHERE token_hash = ${hash}`
}

export async function requireAdmin() {
  try {
    if (await getAdminSession()) return null
    return NextResponse.json({ error: '需要站长登录。' }, { status: 401 })
  } catch {
    return NextResponse.json({ error: '暂时无法检查登录状态。' }, { status: 503 })
  }
}
