'use client'

import { FormEvent, useCallback, useEffect, useState } from 'react'

type AttachmentType = 'film' | 'music' | 'book' | 'link'
type Visibility = 'public' | 'private'

type Moment = {
  id: string
  body: string
  attachment_type: AttachmentType | null
  attachment_title: string | null
  attachment_subtitle: string | null
  attachment_url: string | null
  attachment_image_url: string | null
  visibility: Visibility
  created_at: string
}

type AnalyticsEvent = {
  id: string
  visitor_id: string
  event_type: 'page_view' | 'page_time' | 'click' | 'newsletter_submit'
  path: string
  target: string | null
  duration_ms: number | null
  created_at: string
}

type AnalyticsData = {
  days: number
  summary: {
    page_views: number
    visitors: number
    clicks: number
    subscriptions: number
    average_page_time_ms: number
  }
  events: AnalyticsEvent[]
  popularPages: Array<{ path: string; views: number }>
}

const eventLabels = {
  page_view: '访问页面',
  page_time: '停留时间',
  click: '点击',
  newsletter_submit: '提交订阅',
}

const authErrors: Record<string, string> = {
  oauth: '请在 Vercel 生产环境配置 GITHUB_CLIENT_ID 和 GITHUB_CLIENT_SECRET 后重新部署。',
  client: '请在 Vercel 生产环境配置 GITHUB_CLIENT_ID 后重新部署。',
  secret: '请在 Vercel 生产环境配置 GITHUB_CLIENT_SECRET 后重新部署。',
  owner: '请在 Vercel 生产环境将 GITHUB_ADMIN_ID 设为站长的 GitHub 数字 ID 后重新部署。',
  domain: '请从博客正式域名进入工作台。',
  callback: '请检查 GITHUB_CALLBACK_URL 是否与博客域名和 GitHub 回调路径一致。',
  storage: '会话保存失败，请检查数据库连接和建表状态。',
  state: '登录状态已过期，请重新登录。',
  github: '暂时无法连接 GitHub，请重试。',
  unauthorized: '这个 GitHub 账号没有站长权限。',
  cancelled: '你取消了 GitHub 登录，可以重新试一次。',
}

function errorMessage(payload: unknown, fallback: string) {
  if (
    typeof payload === 'object' &&
    payload !== null &&
    'error' in payload &&
    typeof payload.error === 'string'
  ) {
    return payload.error
  }
  return fallback
}

function formatTime(value: string) {
  return new Intl.DateTimeFormat('zh-CN', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value))
}

function formatDuration(value: number) {
  if (value < 1000) return '少于 1 秒'
  const seconds = Math.round(value / 1000)
  if (seconds < 60) return `${seconds} 秒`
  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = seconds % 60
  return remainingSeconds ? `${minutes} 分 ${remainingSeconds} 秒` : `${minutes} 分钟`
}

export default function StudioDashboard() {
  const [authenticated, setAuthenticated] = useState<boolean | null>(null)
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null)
  const [moments, setMoments] = useState<Moment[]>([])
  const [pageError, setPageError] = useState('')
  const [authError, setAuthError] = useState('')

  const refreshData = useCallback(async () => {
    const [analyticsResponse, momentsResponse] = await Promise.all([
      fetch('/api/admin/analytics?days=30', { cache: 'no-store' }),
      fetch('/api/moments?scope=owner', { cache: 'no-store' }),
    ])
    const [analyticsPayload, momentsPayload] = await Promise.all([
      analyticsResponse.json(),
      momentsResponse.json(),
    ])

    if (analyticsResponse.status === 401 || momentsResponse.status === 401) {
      setAuthenticated(false)
      return
    }
    if (!analyticsResponse.ok) {
      throw new Error(errorMessage(analyticsPayload, '暂时无法读取访问统计。'))
    }
    if (!momentsResponse.ok) {
      throw new Error(errorMessage(momentsPayload, '暂时无法读取片刻。'))
    }

    setPageError('')
    setAnalytics(analyticsPayload)
    setMoments(momentsPayload.moments)
  }, [])

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const error = params.get('error') || ''
    setAuthError(Object.hasOwn(authErrors, error) ? authErrors[error] : '')

    fetch('/api/auth/session', { cache: 'no-store' })
      .then((response) => {
        if (!response.ok) throw new Error('登录状态暂不可用')
        return response.json()
      })
      .then(async (payload) => {
        setAuthenticated(Boolean(payload.authenticated))
        if (payload.authenticated) {
          try {
            await refreshData()
          } catch (error) {
            setPageError(error instanceof Error ? error.message : '工作台暂时无法载入。')
          }
        }
      })
      .catch(() => {
        setAuthenticated(false)
        setAuthError('暂时无法检查登录状态，请刷新后重试。')
      })
  }, [refreshData])

  async function logout() {
    try {
      const result = await fetch('/api/auth/logout', { method: 'POST' })
      if (!result.ok) throw new Error('退出失败')
    } catch {
      setPageError('退出失败，请重试。')
      return
    }
    setAuthError('')
    setAuthenticated(false)
    setAnalytics(null)
    setMoments([])
  }

  if (authenticated === null) {
    return <p className="studio-state">正在打开工作台…</p>
  }

  if (!authenticated) {
    return (
      <section className="studio-login">
        <div className="studio-kicker">
          <span className="studio-status-dot" />
          Allen 的私人空间
        </div>
        <h2>写下片刻，看看最近发生了什么。</h2>
        <p>访客可以阅读公开的片刻。登录后才能发布内容和查看访问记录。</p>
        {authError && (
          <p className="studio-error" role="alert">
            {authError}
          </p>
        )}
        <a className="studio-primary" href="/api/auth/github">
          使用 GitHub 登录
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M4 10h11M10 5l5 5-5 5" />
          </svg>
        </a>
      </section>
    )
  }

  return (
    <div className="studio-workspace">
      <div className="studio-heading">
        <div>
          <div className="studio-kicker">
            <span className="studio-status-dot" />
            只有你能看到
          </div>
          <h2>工作台</h2>
          <p>写一条片刻，或者看看读者最近在哪里停留。</p>
        </div>
        <div className="studio-heading-actions">
          <button
            className="studio-secondary"
            type="button"
            onClick={() =>
              refreshData().catch((error) =>
                setPageError(error instanceof Error ? error.message : '刷新失败。')
              )
            }
          >
            刷新数据
          </button>
          <button className="studio-secondary" type="button" onClick={logout}>
            退出登录
          </button>
        </div>
      </div>

      {pageError && (
        <p className="studio-error" role="alert">
          {pageError}
        </p>
      )}

      <div className="studio-columns">
        <section className="studio-panel studio-compose">
          <div className="studio-panel-heading">
            <div>
              <h3>写一条片刻</h3>
              <p>可以只写一句，也可以附上一张分享卡片。</p>
            </div>
          </div>
          <MomentComposer
            onSaved={async () => {
              setPageError('')
              await refreshData()
            }}
            onError={setPageError}
          />
        </section>

        <section className="studio-panel studio-analytics">
          <div className="studio-panel-heading">
            <div>
              <h3>最近 30 天</h3>
              <p>只记录匿名访客编号、页面、点击和可见停留时间。</p>
            </div>
          </div>
          {analytics ? (
            <AnalyticsSummary data={analytics} />
          ) : (
            <p className="studio-state">统计载入中…</p>
          )}
        </section>
      </div>

      <section className="studio-panel studio-recent">
        <div className="studio-panel-heading">
          <div>
            <h3>最近的片刻</h3>
            <p>私密内容仅在这个工作台里显示。</p>
          </div>
        </div>
        {moments.length ? (
          <ul className="studio-moment-list">
            {moments.map((moment) => (
              <li key={moment.id}>
                <div>
                  <span className={`studio-visibility ${moment.visibility}`}>
                    {moment.visibility === 'public' ? '公开' : '仅自己'}
                  </span>
                  <span>{formatTime(moment.created_at)}</span>
                </div>
                <p>{moment.body || moment.attachment_title || '没有正文的分享卡片'}</p>
                <button
                  className="studio-delete"
                  type="button"
                  onClick={async () => {
                    if (!window.confirm('删除这条片刻？')) return
                    const response = await fetch(`/api/moments?id=${moment.id}`, {
                      method: 'DELETE',
                    })
                    const payload = await response.json()
                    if (!response.ok) {
                      setPageError(errorMessage(payload, '删除失败。'))
                      return
                    }
                    await refreshData().catch(() => setPageError('片刻已删除，请刷新列表。'))
                  }}
                >
                  删除
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="studio-state">还没有片刻。</p>
        )}
      </section>

      <section className="studio-panel studio-events">
        <div className="studio-panel-heading">
          <div>
            <h3>最近的访客动作</h3>
            <p>访客无需登录，系统不采集 IP 地址或邮箱内容。</p>
          </div>
        </div>
        {analytics?.events.length ? (
          <div className="studio-event-list">
            {analytics.events.map((event) => (
              <article key={event.id}>
                <span className="studio-event-type">{eventLabels[event.event_type]}</span>
                <span className="studio-visitor">访客 {event.visitor_id.slice(0, 8)}</span>
                <span className="studio-event-detail">
                  {event.event_type === 'page_time'
                    ? `${event.path} · ${formatDuration(event.duration_ms || 0)}`
                    : event.target
                      ? `${event.path} · ${event.target}`
                      : event.path}
                </span>
                <time dateTime={event.created_at}>{formatTime(event.created_at)}</time>
              </article>
            ))}
          </div>
        ) : (
          <p className="studio-state">还没有访客记录。</p>
        )}
      </section>
    </div>
  )
}

function MomentComposer({
  onSaved,
  onError,
}: {
  onSaved: () => Promise<void>
  onError: (message: string) => void
}) {
  const [body, setBody] = useState('')
  const [withAttachment, setWithAttachment] = useState(false)
  const [type, setType] = useState<AttachmentType>('link')
  const [title, setTitle] = useState('')
  const [subtitle, setSubtitle] = useState('')
  const [url, setUrl] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  const [visibility, setVisibility] = useState<Visibility>('public')
  const [saving, setSaving] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onError('')
    setSaving(true)

    try {
      const response = await fetch('/api/moments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          body,
          visibility,
          attachment: withAttachment ? { type, title, subtitle, url, imageUrl } : undefined,
        }),
      })
      const payload = await response.json()
      if (!response.ok) {
        onError(errorMessage(payload, '保存失败，请稍后重试。'))
        return
      }

      setBody('')
      setWithAttachment(false)
      setTitle('')
      setSubtitle('')
      setUrl('')
      setImageUrl('')
      await onSaved().catch(() => onError('片刻已保存，列表更新失败，请刷新。'))
    } catch {
      onError('网络连接失败，请稍后重试。')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="studio-form" onSubmit={submit}>
      <label>
        <span>写点什么</span>
        <textarea
          value={body}
          onChange={(event) => setBody(event.target.value)}
          maxLength={3000}
          rows={5}
          placeholder="此刻，在想什么？"
        />
      </label>
      <label className="studio-toggle">
        <input
          type="checkbox"
          checked={withAttachment}
          onChange={(event) => setWithAttachment(event.target.checked)}
        />
        添加书影音或链接卡片
      </label>
      {withAttachment && (
        <div className="studio-attachment-fields">
          <label>
            <span>卡片类型</span>
            <select
              value={type}
              onChange={(event) => setType(event.target.value as AttachmentType)}
            >
              <option value="link">分享</option>
              <option value="film">看过</option>
              <option value="music">在听</option>
              <option value="book">读过</option>
            </select>
          </label>
          <label>
            <span>标题</span>
            <input
              required={withAttachment}
              value={title}
              maxLength={160}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="电影、专辑或链接名称"
            />
          </label>
          <label>
            <span>补充说明</span>
            <input
              value={subtitle}
              maxLength={240}
              onChange={(event) => setSubtitle(event.target.value)}
              placeholder="导演、音乐人或一句注释"
            />
          </label>
          <label>
            <span>跳转链接</span>
            <input
              type="url"
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              placeholder="https://…"
            />
          </label>
          <label>
            <span>封面图片地址</span>
            <input
              type="url"
              value={imageUrl}
              onChange={(event) => setImageUrl(event.target.value)}
              placeholder="可选，填写公开图片地址"
            />
          </label>
        </div>
      )}
      <div className="studio-form-footer">
        <label>
          <span>可见范围</span>
          <select
            value={visibility}
            onChange={(event) => setVisibility(event.target.value as Visibility)}
          >
            <option value="public">公开</option>
            <option value="private">仅自己</option>
          </select>
        </label>
        <button className="studio-primary" type="submit" disabled={saving}>
          {saving ? '正在保存…' : visibility === 'private' ? '记录下来' : '发布片刻'}
        </button>
      </div>
    </form>
  )
}

function AnalyticsSummary({ data }: { data: AnalyticsData }) {
  const summaryItems = [
    ['独立访客', data.summary.visitors.toLocaleString('zh-CN')],
    ['页面浏览', data.summary.page_views.toLocaleString('zh-CN')],
    ['点击动作', data.summary.clicks.toLocaleString('zh-CN')],
    ['订阅提交', data.summary.subscriptions.toLocaleString('zh-CN')],
  ]

  return (
    <>
      <div className="studio-metrics">
        {summaryItems.map(([label, value]) => (
          <div className="studio-metric" key={label}>
            <span>{label}</span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>
      <div className="studio-page-list">
        <h4>常看的页面</h4>
        {data.popularPages.length ? (
          data.popularPages.map((page) => (
            <div key={page.path}>
              <span>{page.path}</span>
              <strong>{page.views}</strong>
            </div>
          ))
        ) : (
          <p>还没有页面浏览记录。</p>
        )}
      </div>
      <p className="studio-average">
        平均可见停留时间 <strong>{formatDuration(data.summary.average_page_time_ms)}</strong>
      </p>
    </>
  )
}
