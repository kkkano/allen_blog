import { randomUUID } from 'crypto'
import { getAdminSession } from '@/lib/adminAuth'
import {
  isBotUserAgent,
  isPrefetchRequest,
  isValidVisitorId,
  VISITOR_COOKIE_NAME,
} from '@/lib/analyticsFilter'
import { database } from '@/lib/db'
import { isPlainObject, safePath, safeTarget, isSameOrigin } from '@/lib/requestValidation'
import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

const acceptedEventTypes = new Set(['page_view', 'page_time', 'click', 'newsletter_submit'])
const visitorCookieLifetime = 60 * 60 * 24 * 365

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return new NextResponse(null, { status: 403 })
  if (isPrefetchRequest(request.headers) || isBotUserAgent(request.headers.get('user-agent'))) {
    return new NextResponse(null, { status: 204 })
  }
  if (!database) {
    return NextResponse.json({ error: '访问统计尚未配置数据库。' }, { status: 503 })
  }

  let payload: Record<string, unknown>
  try {
    const parsed = await request.json()
    if (!isPlainObject(parsed)) {
      return NextResponse.json({ error: '统计事件格式不正确。' }, { status: 400 })
    }
    payload = parsed
  } catch {
    return NextResponse.json({ error: '统计事件格式不正确。' }, { status: 400 })
  }

  if (typeof payload.eventType !== 'string' || !acceptedEventTypes.has(payload.eventType)) {
    return NextResponse.json({ error: '统计事件类型不受支持。' }, { status: 400 })
  }

  try {
    if (await getAdminSession()) {
      return new NextResponse(null, { status: 204 })
    }
  } catch {
    // Continue if admin session verification is transiently unavailable.
  }

  const visitorCookieValue = request.cookies.get(VISITOR_COOKIE_NAME)?.value
  const providedVisitorId =
    typeof payload.visitorId === 'string' && isValidVisitorId(payload.visitorId)
      ? payload.visitorId
      : undefined
  const visitorId =
    providedVisitorId || (isValidVisitorId(visitorCookieValue) ? visitorCookieValue : randomUUID())
  const path = safePath(payload.path)
  if (path === '/studio' || path.startsWith('/api/')) return new NextResponse(null, { status: 204 })
  const target = payload.eventType === 'click' ? safeTarget(payload.target) : null
  const durationMs =
    payload.eventType === 'page_time' &&
    typeof payload.durationMs === 'number' &&
    Number.isInteger(payload.durationMs) &&
    payload.durationMs >= 0 &&
    payload.durationMs <= 86400000
      ? payload.durationMs
      : null

  if (payload.eventType === 'page_time' && durationMs === null) {
    return NextResponse.json({ error: '无效的停留时间。' }, { status: 400 })
  }
  try {
    await database`
      INSERT INTO visitor_events (
        visitor_id,
        event_type,
        path,
        target,
        duration_ms
      )
      VALUES (
        ${visitorId}::uuid,
        ${payload.eventType},
        ${path},
        ${target},
        ${durationMs}
      )
    `
    const response = NextResponse.json({ recorded: true }, { status: 201 })

    if (!isValidVisitorId(visitorCookieValue)) {
      response.cookies.set(VISITOR_COOKIE_NAME, visitorId, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: visitorCookieLifetime,
      })
    }

    return response
  } catch {
    return NextResponse.json({ error: '统计暂时不可用。' }, { status: 503 })
  }
}
