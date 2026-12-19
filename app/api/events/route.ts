import { randomUUID } from 'crypto'
import { database } from '@/lib/db'
import { isPlainObject, safePath, safeTarget, isSameOrigin } from '@/lib/requestValidation'
import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

const visitorCookie = 'allen_visitor_id'
const acceptedEventTypes = new Set(['page_view', 'page_time', 'click', 'newsletter_submit'])
const visitorCookieLifetime = 60 * 60 * 24 * 365

function validVisitorId(value: string | undefined) {
  return Boolean(
    value &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
  )
}

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return new NextResponse(null, { status: 403 })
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

  const visitorCookieValue = request.cookies.get(visitorCookie)?.value
  const providedVisitorId =
    typeof payload.visitorId === 'string' && validVisitorId(payload.visitorId)
      ? payload.visitorId
      : undefined
  const visitorId =
    providedVisitorId || (validVisitorId(visitorCookieValue) ? visitorCookieValue! : randomUUID())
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

    if (!validVisitorId(visitorCookieValue)) {
      response.cookies.set(visitorCookie, visitorId, {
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
