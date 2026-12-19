import { requireAdmin } from '@/lib/adminAuth'
import { database } from '@/lib/db'
import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const error = await requireAdmin()
  if (error) return error
  if (!database) {
    return NextResponse.json({ error: '访问统计尚未配置数据库。' }, { status: 503 })
  }

  const requestedDays = Number(new URL(request.url).searchParams.get('days') || 30)
  const days = Number.isInteger(requestedDays) ? Math.min(Math.max(requestedDays, 1), 90) : 30

  try {
    const [summary] = await database`
      SELECT
        COUNT(*) FILTER (WHERE event_type = 'page_view')::int AS page_views,
        COUNT(DISTINCT visitor_id) FILTER (WHERE event_type = 'page_view')::int AS visitors,
        COUNT(*) FILTER (WHERE event_type = 'click')::int AS clicks,
        COUNT(*) FILTER (WHERE event_type = 'newsletter_submit')::int AS subscriptions,
        COALESCE(
          ROUND(AVG(duration_ms) FILTER (WHERE event_type = 'page_time'))::int,
          0
        ) AS average_page_time_ms
      FROM visitor_events
      WHERE created_at >= NOW() - (${days} * INTERVAL '1 day')
    `
    const events = await database`
      SELECT
        id::text,
        visitor_id::text,
        event_type,
        path,
        target,
        duration_ms,
        created_at::text
      FROM visitor_events
      WHERE created_at >= NOW() - (${days} * INTERVAL '1 day')
      ORDER BY created_at DESC, id DESC
      LIMIT 100
    `
    const popularPages = await database`
      SELECT path, COUNT(*)::int AS views
      FROM visitor_events
      WHERE event_type = 'page_view'
        AND created_at >= NOW() - (${days} * INTERVAL '1 day')
      GROUP BY path
      ORDER BY views DESC, path ASC
      LIMIT 8
    `

    return NextResponse.json(
      { days, summary, events, popularPages },
      { headers: { 'Cache-Control': 'no-store' } }
    )
  } catch {
    return NextResponse.json({ error: '暂时无法读取访问统计。' }, { status: 503 })
  }
}
