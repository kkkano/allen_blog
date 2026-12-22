import { requireAdmin } from '@/lib/adminAuth'
import { isValidVisitorId, VISITOR_COOKIE_NAME } from '@/lib/analyticsFilter'
import { database } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

type AnalyticsScope = 'real' | 'all'

export async function GET(request: NextRequest) {
  const error = await requireAdmin()
  if (error) return error
  if (!database) {
    return NextResponse.json({ error: '访问统计尚未配置数据库。' }, { status: 503 })
  }

  const searchParams = new URL(request.url).searchParams
  const requestedDays = Number(searchParams.get('days') || 30)
  const days = Number.isInteger(requestedDays) ? Math.min(Math.max(requestedDays, 1), 90) : 30
  const scope: AnalyticsScope = searchParams.get('scope') === 'all' ? 'all' : 'real'
  const isRealScope = scope === 'real'

  const selfIdSet = new Set<string>()
  const cookieVisitorId = request.cookies.get(VISITOR_COOKIE_NAME)?.value
  const queryVisitorId = searchParams.get('selfVisitorId')
  if (isValidVisitorId(cookieVisitorId)) selfIdSet.add(cookieVisitorId.trim().toLowerCase())
  if (isValidVisitorId(queryVisitorId)) selfIdSet.add(queryVisitorId.trim().toLowerCase())
  const selfVisitorIds = Array.from(selfIdSet)

  try {
    const [[summaryRow], events, popularPages] = await Promise.all([
      database`
        WITH window_events AS (
          SELECT visitor_id, event_type, duration_ms
          FROM visitor_events
          WHERE created_at >= NOW() - (${days} * INTERVAL '1 day')
        ),
        visitor_stats AS (
          SELECT
            visitor_id,
            COUNT(*) FILTER (WHERE event_type = 'page_view')::int AS pv,
            COUNT(*) FILTER (WHERE event_type = 'click')::int AS clicks,
            COUNT(*) FILTER (WHERE event_type = 'page_time' AND duration_ms >= 1000)::int AS dwell,
            COUNT(*) FILTER (WHERE event_type = 'newsletter_submit')::int AS subs
          FROM window_events
          GROUP BY visitor_id
        ),
        real_visitors AS (
          SELECT visitor_id
          FROM visitor_stats
          WHERE NOT (visitor_id::text = ANY(${selfVisitorIds}::text[]))
            AND (pv >= 2 OR clicks > 0 OR dwell > 0 OR subs > 0)
        ),
        scoped_events AS (
          SELECT we.*
          FROM window_events we
          WHERE ${isRealScope} = FALSE
             OR we.visitor_id IN (SELECT visitor_id FROM real_visitors)
        )
        SELECT
          COUNT(*) FILTER (WHERE event_type = 'page_view')::int AS page_views,
          COUNT(DISTINCT visitor_id) FILTER (WHERE event_type = 'page_view')::int AS visitors,
          COUNT(*) FILTER (WHERE event_type = 'click')::int AS clicks,
          COUNT(*) FILTER (WHERE event_type = 'newsletter_submit')::int AS subscriptions,
          COALESCE(
            ROUND(AVG(duration_ms) FILTER (WHERE event_type = 'page_time'))::int,
            0
          ) AS average_page_time_ms,
          (SELECT COUNT(*) FILTER (WHERE pv > 0)::int FROM visitor_stats) AS raw_visitors,
          (
            SELECT COUNT(*) FILTER (
              WHERE pv > 0 AND visitor_id::text = ANY(${selfVisitorIds}::text[])
            )::int
            FROM visitor_stats
          ) AS excluded_self_visitors,
          (
            SELECT COUNT(*) FILTER (WHERE pv > 0)::int
            FROM visitor_stats
            WHERE visitor_id IN (SELECT visitor_id FROM real_visitors)
          ) AS real_visitors
        FROM scoped_events
      `,
      database`
        WITH window_events AS (
          SELECT id, visitor_id, event_type, path, target, duration_ms, created_at
          FROM visitor_events
          WHERE created_at >= NOW() - (${days} * INTERVAL '1 day')
        ),
        visitor_stats AS (
          SELECT
            visitor_id,
            COUNT(*) FILTER (WHERE event_type = 'page_view')::int AS pv,
            COUNT(*) FILTER (WHERE event_type = 'click')::int AS clicks,
            COUNT(*) FILTER (WHERE event_type = 'page_time' AND duration_ms >= 1000)::int AS dwell,
            COUNT(*) FILTER (WHERE event_type = 'newsletter_submit')::int AS subs
          FROM window_events
          GROUP BY visitor_id
        ),
        real_visitors AS (
          SELECT visitor_id
          FROM visitor_stats
          WHERE NOT (visitor_id::text = ANY(${selfVisitorIds}::text[]))
            AND (pv >= 2 OR clicks > 0 OR dwell > 0 OR subs > 0)
        )
        SELECT
          we.id::text,
          we.visitor_id::text,
          we.event_type,
          we.path,
          we.target,
          we.duration_ms,
          we.created_at::text
        FROM window_events we
        WHERE ${isRealScope} = FALSE
           OR we.visitor_id IN (SELECT visitor_id FROM real_visitors)
        ORDER BY we.created_at DESC, we.id DESC
        LIMIT 100
      `,
      database`
        WITH window_events AS (
          SELECT visitor_id, event_type, path, duration_ms
          FROM visitor_events
          WHERE created_at >= NOW() - (${days} * INTERVAL '1 day')
        ),
        visitor_stats AS (
          SELECT
            visitor_id,
            COUNT(*) FILTER (WHERE event_type = 'page_view')::int AS pv,
            COUNT(*) FILTER (WHERE event_type = 'click')::int AS clicks,
            COUNT(*) FILTER (WHERE event_type = 'page_time' AND duration_ms >= 1000)::int AS dwell,
            COUNT(*) FILTER (WHERE event_type = 'newsletter_submit')::int AS subs
          FROM window_events
          GROUP BY visitor_id
        ),
        real_visitors AS (
          SELECT visitor_id
          FROM visitor_stats
          WHERE NOT (visitor_id::text = ANY(${selfVisitorIds}::text[]))
            AND (pv >= 2 OR clicks > 0 OR dwell > 0 OR subs > 0)
        )
        SELECT we.path, COUNT(*)::int AS views
        FROM window_events we
        WHERE we.event_type = 'page_view'
          AND (
            ${isRealScope} = FALSE
            OR we.visitor_id IN (SELECT visitor_id FROM real_visitors)
          )
        GROUP BY we.path
        ORDER BY views DESC, we.path ASC
        LIMIT 8
      `,
    ])

    const rawVisitors = Number(summaryRow?.raw_visitors ?? 0)
    const excludedSelfVisitors = Number(summaryRow?.excluded_self_visitors ?? 0)
    const realVisitors = Number(summaryRow?.real_visitors ?? 0)
    const filteredBotVisitors = Math.max(0, rawVisitors - excludedSelfVisitors - realVisitors)

    return NextResponse.json(
      {
        days,
        scope,
        summary: {
          page_views: Number(summaryRow?.page_views ?? 0),
          visitors: Number(summaryRow?.visitors ?? 0),
          clicks: Number(summaryRow?.clicks ?? 0),
          subscriptions: Number(summaryRow?.subscriptions ?? 0),
          average_page_time_ms: Number(summaryRow?.average_page_time_ms ?? 0),
        },
        meta: {
          raw_visitors: rawVisitors,
          real_visitors: realVisitors,
          excluded_self_visitors: excludedSelfVisitors,
          filtered_bot_visitors: filteredBotVisitors,
          self_visitor_ids: selfVisitorIds,
        },
        events,
        popularPages,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    )
  } catch {
    return NextResponse.json({ error: '暂时无法读取访问统计。' }, { status: 503 })
  }
}
