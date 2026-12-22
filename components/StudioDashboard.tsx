'use client'

import {
  ChangeEvent,
  ClipboardEvent,
  DragEvent,
  FormEvent,
  KeyboardEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import Image from 'next/image'
import Link from '@/components/Link'
import {
  ADMIN_IGNORE_STORAGE_KEY,
  isValidVisitorId,
  VISITOR_STORAGE_KEY,
} from '@/lib/analyticsFilter'
import {
  fallbackAttachmentTitle,
  MAX_MOMENT_IMAGES,
  normalizeMomentImages,
  parseHttpUrl,
  resolveAttachmentUrl,
  type AttachmentType,
  type Moment,
  type MomentImage,
  type MomentVisibility as Visibility,
} from '@/lib/moments'

type EventType = 'page_view' | 'page_time' | 'click' | 'newsletter_submit'
type DaysRange = 7 | 30 | 90
type AnalyticsScope = 'real' | 'all'
type MomentFilter = 'all' | Visibility
type EventFilter = 'all' | EventType

type AnalyticsEvent = {
  id: string
  visitor_id: string
  event_type: EventType
  path: string
  target: string | null
  duration_ms: number | null
  created_at: string
}

type AnalyticsData = {
  days: number
  scope?: AnalyticsScope
  summary: {
    page_views: number
    visitors: number
    clicks: number
    subscriptions: number
    average_page_time_ms: number
  }
  meta?: {
    raw_visitors: number
    real_visitors: number
    excluded_self_visitors: number
    filtered_bot_visitors: number
    self_visitor_ids: string[]
  }
  events: AnalyticsEvent[]
  popularPages: Array<{ path: string; views: number }>
}

const MAX_BODY_LENGTH = 3000
const INITIAL_EVENTS_COUNT = 15

const daysOptions: Array<{ value: DaysRange; label: string }> = [
  { value: 7, label: '7 天' },
  { value: 30, label: '30 天' },
  { value: 90, label: '90 天' },
]

const scopeOptions: Array<{ value: AnalyticsScope; label: string }> = [
  { value: 'real', label: '真实访客' },
  { value: 'all', label: '全部原始' },
]

const attachmentOptions: Array<{ value: AttachmentType; label: string; placeholder: string }> = [
  { value: 'link', label: '分享', placeholder: '文章、项目或网页标题' },
  { value: 'film', label: '看过', placeholder: '电影或剧集名称' },
  { value: 'music', label: '在听', placeholder: '专辑或单曲名称' },
  { value: 'book', label: '读过', placeholder: '书名' },
]

const attachmentLabels: Record<AttachmentType, string> = {
  link: '分享',
  film: '看过',
  music: '在听',
  book: '读过',
}

const eventLabels: Record<EventType, string> = {
  page_view: '访问页面',
  page_time: '停留时间',
  click: '点击动作',
  newsletter_submit: '提交订阅',
}

const eventFilterOptions: Array<{ value: EventFilter; label: string }> = [
  { value: 'all', label: '全部' },
  { value: 'page_view', label: '访问页面' },
  { value: 'page_time', label: '停留时间' },
  { value: 'click', label: '点击' },
  { value: 'newsletter_submit', label: '订阅' },
]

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

function formatSyncTime(value: Date) {
  return new Intl.DateTimeFormat('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(value)
}

function formatDuration(value: number) {
  if (value <= 0) return '0 秒'
  if (value < 1000) return '少于 1 秒'
  const seconds = Math.round(value / 1000)
  if (seconds < 60) return `${seconds} 秒`
  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = seconds % 60
  return remainingSeconds ? `${minutes} 分 ${remainingSeconds} 秒` : `${minutes} 分钟`
}

function isHttpUrl(value: string) {
  return Boolean(parseHttpUrl(value))
}

async function prepareImageForUpload(file: File): Promise<File> {
  // Keep animated GIFs intact.
  if (file.type === 'image/gif') return file

  const maxDimension = 2200
  const maxRawBytes = 1.2 * 1024 * 1024

  try {
    const objectUrl = URL.createObjectURL(file)
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const element = new window.Image()
        element.onload = () => resolve(element)
        element.onerror = () => reject(new Error('decode failed'))
        element.src = objectUrl
      })

      const largestSide = Math.max(img.naturalWidth, img.naturalHeight)
      if (largestSide <= maxDimension && file.size <= maxRawBytes) {
        return file
      }

      const scale = largestSide > maxDimension ? maxDimension / largestSide : 1
      const width = Math.max(1, Math.round(img.naturalWidth * scale))
      const height = Math.max(1, Math.round(img.naturalHeight * scale))
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      if (!ctx) return file
      ctx.drawImage(img, 0, 0, width, height)

      const targetType = file.type === 'image/png' ? 'image/webp' : 'image/webp'
      let blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, targetType, 0.86)
      )
      if (!blob) {
        blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(resolve, 'image/jpeg', 0.86)
        )
      }
      if (!blob || blob.size >= file.size) return file
      const ext = blob.type === 'image/jpeg' ? 'jpg' : 'webp'
      const baseName = file.name.replace(/\.[^.]+$/, '') || 'image'
      return new File([blob], `${baseName}.${ext}`, { type: blob.type })
    } finally {
      URL.revokeObjectURL(objectUrl)
    }
  } catch {
    return file
  }
}

class UploadRequestError extends Error {
  code?: string
  constructor(message: string, code?: string) {
    super(message)
    this.code = code
  }
}

async function uploadImageFile(file: File): Promise<string> {
  const prepared = await prepareImageForUpload(file)
  const formData = new FormData()
  formData.append('file', prepared)

  const response = await fetch('/api/moments/upload', {
    method: 'POST',
    body: formData,
  })
  const payload = await response.json().catch(() => ({}))
  if (!response.ok || typeof payload.url !== 'string') {
    throw new UploadRequestError(
      errorMessage(payload, '图片上传失败，请稍后重试。'),
      typeof payload.code === 'string' ? payload.code : undefined
    )
  }
  return payload.url
}

export default function StudioDashboard() {
  const [authenticated, setAuthenticated] = useState<boolean | null>(null)
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null)
  const [moments, setMoments] = useState<Moment[]>([])
  const [days, setDays] = useState<DaysRange>(30)
  const [analyticsScope, setAnalyticsScope] = useState<AnalyticsScope>('real')
  const [analyticsLoading, setAnalyticsLoading] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null)
  const [pageError, setPageError] = useState('')
  const [authError, setAuthError] = useState('')
  const [notice, setNotice] = useState('')
  const [editingMoment, setEditingMoment] = useState<Moment | null>(null)

  const composerRef = useRef<HTMLTextAreaElement>(null)
  const noticeTimerRef = useRef<number | null>(null)
  const analyticsReqIdRef = useRef(0)

  const showNotice = useCallback((message: string) => {
    setNotice(message)
    if (noticeTimerRef.current) {
      window.clearTimeout(noticeTimerRef.current)
    }
    noticeTimerRef.current = window.setTimeout(() => {
      setNotice('')
    }, 3600)
  }, [])

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current)
    }
  }, [])

  const fetchAnalytics = useCallback(async (targetDays: DaysRange, targetScope: AnalyticsScope) => {
    const params = new URLSearchParams({
      days: String(targetDays),
      scope: targetScope,
    })
    try {
      const storedVisitorId = window.localStorage.getItem(VISITOR_STORAGE_KEY)
      if (isValidVisitorId(storedVisitorId)) {
        params.set('selfVisitorId', storedVisitorId)
      }
    } catch {
      // Ignore storage read failures in restricted browser modes.
    }
    const response = await fetch(`/api/admin/analytics?${params.toString()}`, {
      cache: 'no-store',
    })
    const payload = await response.json()
    if (response.status === 401) {
      setAuthenticated(false)
      return null
    }
    if (!response.ok) {
      throw new Error(errorMessage(payload, '暂时无法读取访问统计。'))
    }
    return payload as AnalyticsData
  }, [])

  const fetchMoments = useCallback(async () => {
    const response = await fetch('/api/moments?scope=owner', { cache: 'no-store' })
    const payload = await response.json()
    if (response.status === 401) {
      setAuthenticated(false)
      return null
    }
    if (!response.ok) {
      throw new Error(errorMessage(payload, '暂时无法读取片刻。'))
    }
    return (payload.moments as Moment[]).map((item) => ({
      ...item,
      images: normalizeMomentImages(item.images),
    }))
  }, [])

  const refreshData = useCallback(
    async (targetDays: DaysRange, targetScope: AnalyticsScope) => {
      const reqId = ++analyticsReqIdRef.current
      const [analyticsPayload, momentsPayload] = await Promise.all([
        fetchAnalytics(targetDays, targetScope),
        fetchMoments(),
      ])
      if (analyticsPayload === null || momentsPayload === null) return
      if (reqId !== analyticsReqIdRef.current) return

      setPageError('')
      setAnalytics(analyticsPayload)
      setMoments(momentsPayload)
      setLastSyncedAt(new Date())
    },
    [fetchAnalytics, fetchMoments]
  )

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
            window.localStorage.setItem(ADMIN_IGNORE_STORAGE_KEY, '1')
          } catch {
            // Ignore storage write failures in restricted browser modes.
          }
          try {
            await refreshData(30, 'real')
          } catch (err) {
            setPageError(err instanceof Error ? err.message : '工作台暂时无法载入。')
          }
        }
      })
      .catch(() => {
        setAuthenticated(false)
        setAuthError('暂时无法检查登录状态，请刷新后重试。')
      })
  }, [refreshData])

  async function reloadAnalytics(nextDays: DaysRange, nextScope: AnalyticsScope) {
    setAnalyticsLoading(true)
    const reqId = ++analyticsReqIdRef.current
    try {
      const payload = await fetchAnalytics(nextDays, nextScope)
      if (payload && reqId === analyticsReqIdRef.current) {
        setPageError('')
        setAnalytics(payload)
        setLastSyncedAt(new Date())
      }
    } catch (err) {
      if (reqId === analyticsReqIdRef.current) {
        setPageError(err instanceof Error ? err.message : '统计筛选切换失败。')
      }
    } finally {
      if (reqId === analyticsReqIdRef.current) {
        setAnalyticsLoading(false)
      }
    }
  }

  async function handleDaysChange(nextDays: DaysRange) {
    if (nextDays === days) return
    setDays(nextDays)
    await reloadAnalytics(nextDays, analyticsScope)
  }

  async function handleScopeChange(nextScope: AnalyticsScope) {
    if (nextScope === analyticsScope) return
    setAnalyticsScope(nextScope)
    await reloadAnalytics(days, nextScope)
  }

  async function handleManualRefresh() {
    if (refreshing) return
    setRefreshing(true)
    try {
      await refreshData(days, analyticsScope)
      showNotice('数据已更新至最新状态')
    } catch (err) {
      setPageError(err instanceof Error ? err.message : '刷新失败。')
    } finally {
      setRefreshing(false)
    }
  }

  async function logout() {
    if (loggingOut) return
    setLoggingOut(true)
    try {
      const result = await fetch('/api/auth/logout', { method: 'POST' })
      if (!result.ok) throw new Error('退出失败')
    } catch {
      setPageError('退出失败，请重试。')
      setLoggingOut(false)
      return
    }
    setLoggingOut(false)
    setAuthError('')
    setNotice('')
    setEditingMoment(null)
    setAuthenticated(false)
    setAnalytics(null)
    setMoments([])
  }

  async function handleDeleteMoment(id: string) {
    const response = await fetch(`/api/moments?id=${id}`, { method: 'DELETE' })
    const payload = await response.json()
    if (!response.ok) {
      throw new Error(errorMessage(payload, '删除失败。'))
    }
    setMoments((prev) => prev.filter((item) => item.id !== id))
    setEditingMoment((prev) => (prev?.id === id ? null : prev))
    showNotice('已删除该条片刻')
    refreshData(days, analyticsScope).catch(() =>
      setPageError('片刻已删除，但同步列表失败，请稍后刷新。')
    )
  }

  function focusComposer(moveCursorToEnd = false) {
    const textarea = composerRef.current
    if (!textarea) return
    textarea.scrollIntoView({ behavior: 'smooth', block: 'center' })
    window.setTimeout(() => {
      textarea.focus()
      if (moveCursorToEnd) {
        const len = textarea.value.length
        textarea.setSelectionRange(len, len)
      }
    }, 220)
  }

  function handleStartEdit(moment: Moment) {
    setPageError('')
    setEditingMoment(moment)
    focusComposer(true)
  }

  if (authenticated === null) {
    return <StudioSkeleton />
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
      <header className="studio-heading">
        <div>
          <div className="studio-kicker">
            <span className="studio-status-dot" />
            <span>只有你能看到</span>
            {lastSyncedAt && (
              <span className="studio-sync-time">· {formatSyncTime(lastSyncedAt)} 已同步</span>
            )}
          </div>
          <h2>工作台</h2>
          <p>写一条片刻，或者看看读者最近在哪里停留。</p>
        </div>
        <div className="studio-heading-actions">
          <Link className="studio-secondary" href="/moments">
            <span>查看公开片刻</span>
            <svg viewBox="0 0 20 20" aria-hidden="true" className="studio-btn-icon">
              <path d="M11 4h5v5M16 4l-7 7" />
              <path d="M14 11v4a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h4" />
            </svg>
          </Link>
          <button
            className={`studio-secondary${refreshing ? ' is-spinning' : ''}`}
            type="button"
            disabled={refreshing}
            onClick={handleManualRefresh}
          >
            <svg viewBox="0 0 20 20" aria-hidden="true" className="studio-btn-icon">
              <path d="M16.5 10a6.5 6.5 0 1 1-1.9-4.6L16.5 7.3" />
              <path d="M16.5 3.5v3.8h-3.8" />
            </svg>
            <span>{refreshing ? '刷新中…' : '刷新数据'}</span>
          </button>
          <button
            className="studio-secondary studio-logout-btn"
            type="button"
            disabled={loggingOut}
            onClick={logout}
          >
            {loggingOut ? '退出中…' : '退出登录'}
          </button>
        </div>
      </header>

      {pageError && (
        <div className="studio-banner studio-error" role="alert">
          <span>{pageError}</span>
          <button
            type="button"
            className="studio-banner-close"
            aria-label="关闭提示"
            onClick={() => setPageError('')}
          >
            ×
          </button>
        </div>
      )}

      {notice && (
        <div className="studio-banner studio-notice" role="status" aria-live="polite">
          <span className="studio-notice-dot" aria-hidden="true" />
          <span>{notice}</span>
          <button
            type="button"
            className="studio-banner-close"
            aria-label="关闭提示"
            onClick={() => setNotice('')}
          >
            ×
          </button>
        </div>
      )}

      <AnalyticsOverview
        data={analytics}
        days={days}
        scope={analyticsScope}
        loading={analyticsLoading}
        onChangeDays={handleDaysChange}
        onChangeScope={handleScopeChange}
      />

      <div className="studio-columns">
        <section className={`studio-panel studio-compose${editingMoment ? ' is-editing' : ''}`}>
          <div className="studio-panel-heading">
            <div>
              <h3>{editingMoment ? '编辑片刻' : '写一条片刻'}</h3>
              <p>
                {editingMoment
                  ? `正在修改 ${formatTime(editingMoment.created_at)} 的片刻，保存后保留原发布时间。`
                  : '可以只写一句、直接配几张图，也可以附上一张书影音或链接卡片。'}
              </p>
            </div>
            {editingMoment && (
              <button
                type="button"
                className="studio-secondary studio-cancel-edit-btn"
                onClick={() => setEditingMoment(null)}
              >
                取消编辑
              </button>
            )}
          </div>
          <MomentComposer
            textareaRef={composerRef}
            editingMoment={editingMoment}
            onCancelEdit={() => setEditingMoment(null)}
            onSaved={async (mode, visibility, savedMoment) => {
              setPageError('')
              if (mode === 'update' && savedMoment) {
                setMoments((prev) =>
                  prev.map((item) => (item.id === savedMoment.id ? savedMoment : item))
                )
                setEditingMoment(null)
                showNotice('已保存片刻修改')
              } else {
                showNotice(visibility === 'private' ? '已私密记录下来' : '片刻已公开发布')
              }
              await refreshData(days, analyticsScope)
            }}
            onError={setPageError}
          />
        </section>

        <PopularPagesPanel data={analytics} days={days} loading={analyticsLoading} />
      </div>

      <RecentMomentsPanel
        moments={moments}
        editingId={editingMoment?.id ?? null}
        onEdit={handleStartEdit}
        onCancelEdit={() => setEditingMoment(null)}
        onDelete={handleDeleteMoment}
        onError={setPageError}
        onStartWriting={() => focusComposer(false)}
      />

      <RecentEventsPanel
        events={analytics?.events ?? []}
        days={days}
        scope={analyticsScope}
        selfVisitorIds={analytics?.meta?.self_visitor_ids ?? []}
        loading={!analytics}
      />
    </div>
  )
}

function StudioSkeleton() {
  return (
    <div className="studio-workspace studio-skeleton" aria-busy="true" aria-label="正在打开工作台">
      <div className="studio-heading">
        <div>
          <div className="studio-skel-line w-28" />
          <div className="studio-skel-title" />
          <div className="studio-skel-line w-64" />
        </div>
      </div>
      <div className="studio-panel">
        <div className="studio-kpi-grid">
          {Array.from({ length: 5 }).map((_, index) => (
            <div className="studio-kpi studio-skel-card" key={index} />
          ))}
        </div>
      </div>
      <div className="studio-columns">
        <div className="studio-panel studio-skel-block" />
        <div className="studio-panel studio-skel-block" />
      </div>
    </div>
  )
}

function AnalyticsOverview({
  data,
  days,
  scope,
  loading,
  onChangeDays,
  onChangeScope,
}: {
  data: AnalyticsData | null
  days: DaysRange
  scope: AnalyticsScope
  loading: boolean
  onChangeDays: (days: DaysRange) => void
  onChangeScope: (scope: AnalyticsScope) => void
}) {
  const kpiItems = data
    ? [
        {
          label: scope === 'real' ? '真实访客' : '独立访客',
          value: data.summary.visitors.toLocaleString('zh-CN'),
          tone: 'mint',
        },
        {
          label: '页面浏览',
          value: data.summary.page_views.toLocaleString('zh-CN'),
          tone: 'accent',
        },
        {
          label: '点击动作',
          value: data.summary.clicks.toLocaleString('zh-CN'),
          tone: 'peach',
        },
        {
          label: '订阅提交',
          value: data.summary.subscriptions.toLocaleString('zh-CN'),
          tone: 'berry',
        },
        {
          label: '平均停留',
          value: formatDuration(data.summary.average_page_time_ms),
          tone: 'neutral',
        },
      ]
    : null

  const meta = data?.meta
  let subtitle = '已自动排除站长本人并过滤爬虫与无互动抓取，仅统计真实访问。'
  if (meta) {
    if (scope === 'real') {
      const selfPart =
        meta.excluded_self_visitors > 0
          ? `站长本人（${meta.excluded_self_visitors}）与 `
          : '站长与 '
      subtitle = `已自动排除${selfPart}${meta.filtered_bot_visitors.toLocaleString('zh-CN')} 个疑似爬虫/无互动访问（原始共 ${meta.raw_visitors.toLocaleString('zh-CN')} 个）。`
    } else {
      subtitle = `当前展示全部原始记录（共 ${meta.raw_visitors.toLocaleString('zh-CN')} 个访客编号，其中真实访客 ${meta.real_visitors.toLocaleString('zh-CN')} 个）。`
    }
  }

  return (
    <section className="studio-panel studio-overview">
      <div className="studio-panel-heading">
        <div>
          <h3>最近 {days} 天概览</h3>
          <p>{subtitle}</p>
        </div>
        <div className="studio-overview-controls">
          <div className="studio-segmented" role="group" aria-label="访客过滤口径">
            {scopeOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                className="studio-seg-btn"
                aria-pressed={scope === option.value}
                disabled={loading}
                onClick={() => onChangeScope(option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>
          <div className="studio-segmented" role="group" aria-label="统计时间范围">
            {daysOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                className="studio-seg-btn"
                aria-pressed={days === option.value}
                disabled={loading}
                onClick={() => onChangeDays(option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      </div>
      {kpiItems ? (
        <div className={`studio-kpi-grid${loading ? ' is-loading' : ''}`}>
          {kpiItems.map((item) => (
            <div className={`studio-kpi tone-${item.tone}`} key={item.label}>
              <span className="studio-kpi-label">
                <i className="studio-kpi-dot" aria-hidden="true" />
                {item.label}
              </span>
              <strong>{item.value}</strong>
            </div>
          ))}
        </div>
      ) : (
        <div className="studio-kpi-grid">
          {Array.from({ length: 5 }).map((_, index) => (
            <div className="studio-kpi studio-skel-card" key={index} />
          ))}
        </div>
      )}
    </section>
  )
}

function PopularPagesPanel({
  data,
  days,
  loading,
}: {
  data: AnalyticsData | null
  days: DaysRange
  loading: boolean
}) {
  const pages = data?.popularPages ?? []
  const maxViews = pages.length ? Math.max(...pages.map((p) => p.views), 1) : 1
  const totalViews = data?.summary.page_views ?? 0

  return (
    <section className={`studio-panel studio-popular${loading ? ' is-loading' : ''}`}>
      <div className="studio-panel-heading">
        <div>
          <h3>常看的页面</h3>
          <p>最近 {days} 天浏览量最高的路径。</p>
        </div>
        {totalViews > 0 && (
          <span className="studio-panel-badge">{totalViews.toLocaleString('zh-CN')} 次浏览</span>
        )}
      </div>

      {!data ? (
        <p className="studio-state">统计载入中…</p>
      ) : pages.length ? (
        <ol className="studio-page-rank">
          {pages.map((page, index) => {
            const widthPercent = Math.max(8, Math.round((page.views / maxViews) * 100))
            const sharePercent = totalViews > 0 ? Math.round((page.views / totalViews) * 100) : 0
            return (
              <li key={page.path}>
                <Link href={page.path} className="studio-page-row">
                  <span className={`studio-rank-num${index < 3 ? ' is-top' : ''}`}>
                    {index + 1}
                  </span>
                  <span className="studio-page-main">
                    <span className="studio-page-meta">
                      <span className="studio-page-path" title={page.path}>
                        {page.path}
                      </span>
                      <span className="studio-page-count">
                        <strong>{page.views.toLocaleString('zh-CN')}</strong>
                        {sharePercent > 0 && <small>{sharePercent}%</small>}
                      </span>
                    </span>
                    <span className="studio-page-bar" aria-hidden="true">
                      <span style={{ width: `${widthPercent}%` }} />
                    </span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ol>
      ) : (
        <p className="studio-state">还没有页面浏览记录。</p>
      )}
    </section>
  )
}

function MomentComposer({
  textareaRef,
  editingMoment,
  onCancelEdit,
  onSaved,
  onError,
}: {
  textareaRef: React.RefObject<HTMLTextAreaElement>
  editingMoment: Moment | null
  onCancelEdit: () => void
  onSaved: (mode: 'create' | 'update', visibility: Visibility, moment?: Moment) => Promise<void>
  onError: (message: string) => void
}) {
  const [body, setBody] = useState('')
  const [bodyEn, setBodyEn] = useState('')
  const [images, setImages] = useState<MomentImage[]>([])
  const [uploadingCount, setUploadingCount] = useState(0)
  const [imageHint, setImageHint] = useState('')
  const [showImageUrlInput, setShowImageUrlInput] = useState(false)
  const [imageUrlDraft, setImageUrlDraft] = useState('')
  const [isDraggingImages, setIsDraggingImages] = useState(false)

  const [withAttachment, setWithAttachment] = useState(false)
  const [type, setType] = useState<AttachmentType>('link')
  const [title, setTitle] = useState('')
  const [titleEn, setTitleEn] = useState('')
  const [subtitle, setSubtitle] = useState('')
  const [subtitleEn, setSubtitleEn] = useState('')
  const [url, setUrl] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  const [previewImgError, setPreviewImgError] = useState(false)
  const [previewLoading, setPreviewLoading] = useState(false)
  const [previewHint, setPreviewHint] = useState('')
  const [uploadingCover, setUploadingCover] = useState(false)

  const [visibility, setVisibility] = useState<Visibility>('public')
  const [saving, setSaving] = useState(false)

  const formRef = useRef<HTMLFormElement>(null)
  const imageInputRef = useRef<HTMLInputElement>(null)
  const coverInputRef = useRef<HTMLInputElement>(null)
  const previewReqIdRef = useRef(0)
  const isEditing = Boolean(editingMoment)

  const trimmedBody = body.trim()
  const trimmedBodyEn = bodyEn.trim()
  const trimmedTitle = title.trim()
  const trimmedTitleEn = titleEn.trim()
  const resolvedDraftUrl = resolveAttachmentUrl(url, title, titleEn)
  const previewTitle =
    trimmedTitle ||
    trimmedTitleEn ||
    (resolvedDraftUrl ? fallbackAttachmentTitle(resolvedDraftUrl) : '')
  const hasValidAttachmentDraft = Boolean(trimmedTitle || trimmedTitleEn || resolvedDraftUrl)
  const isUploading = uploadingCount > 0 || uploadingCover
  const canSubmit =
    !saving &&
    !isUploading &&
    (Boolean(trimmedBody) ||
      Boolean(trimmedBodyEn) ||
      images.length > 0 ||
      (withAttachment && hasValidAttachmentDraft))
  const remainingWarning = body.length >= MAX_BODY_LENGTH - 300
  const activeOption = attachmentOptions.find((item) => item.value === type) ?? attachmentOptions[0]
  const hasAttachmentDraft = Boolean(title || titleEn || subtitle || subtitleEn || url || imageUrl)

  useEffect(() => {
    setPreviewImgError(false)
  }, [imageUrl])

  useEffect(() => {
    if (editingMoment) {
      setBody(editingMoment.body)
      setBodyEn(editingMoment.body_en ?? '')
      setImages(normalizeMomentImages(editingMoment.images))
      setImageHint('')
      setShowImageUrlInput(false)
      setImageUrlDraft('')
      const hasCard = Boolean(
        editingMoment.attachment_type &&
        (editingMoment.attachment_title ||
          editingMoment.attachment_title_en ||
          editingMoment.attachment_url)
      )
      setWithAttachment(hasCard)
      setType(editingMoment.attachment_type ?? 'link')
      setTitle(editingMoment.attachment_title ?? '')
      setTitleEn(editingMoment.attachment_title_en ?? '')
      setSubtitle(editingMoment.attachment_subtitle ?? '')
      setSubtitleEn(editingMoment.attachment_subtitle_en ?? '')
      setUrl(
        resolveAttachmentUrl(
          editingMoment.attachment_url,
          editingMoment.attachment_title,
          editingMoment.attachment_title_en
        ) ?? ''
      )
      setImageUrl(editingMoment.attachment_image_url ?? '')
      setVisibility(editingMoment.visibility)
      setPreviewImgError(false)
      setPreviewHint('')
      return
    }
    setBody('')
    setBodyEn('')
    setImages([])
    setImageHint('')
    setShowImageUrlInput(false)
    setImageUrlDraft('')
    setWithAttachment(false)
    setType('link')
    setTitle('')
    setTitleEn('')
    setSubtitle('')
    setSubtitleEn('')
    setUrl('')
    setImageUrl('')
    setVisibility('public')
    setPreviewImgError(false)
    setPreviewHint('')
  }, [editingMoment])

  function clearAttachmentFields() {
    setTitle('')
    setTitleEn('')
    setSubtitle('')
    setSubtitleEn('')
    setUrl('')
    setImageUrl('')
    setPreviewImgError(false)
    setPreviewHint('')
  }

  async function handleUploadFiles(fileList: FileList | File[]) {
    const files = Array.from(fileList).filter((file) => file.type.startsWith('image/'))
    if (files.length === 0) return

    const remainingSlots = MAX_MOMENT_IMAGES - images.length
    if (remainingSlots <= 0) {
      setImageHint(`最多添加 ${MAX_MOMENT_IMAGES} 张配图。`)
      return
    }

    const batch = files.slice(0, remainingSlots)
    if (files.length > remainingSlots) {
      setImageHint(`已选取前 ${remainingSlots} 张（单条最多 ${MAX_MOMENT_IMAGES} 张）。`)
    } else {
      setImageHint('')
    }

    setUploadingCount((prev) => prev + batch.length)
    try {
      const results = await Promise.allSettled(batch.map((file) => uploadImageFile(file)))
      const uploaded: MomentImage[] = []
      let firstError = ''
      let blobUnconfigured = false

      for (const result of results) {
        if (result.status === 'fulfilled') {
          uploaded.push({ url: result.value })
        } else {
          if (!firstError && result.reason instanceof Error) {
            firstError = result.reason.message
          }
          if (
            result.reason instanceof UploadRequestError &&
            result.reason.code === 'BLOB_UNCONFIGURED'
          ) {
            blobUnconfigured = true
          }
        }
      }

      if (uploaded.length > 0) {
        setImages((prev) => [...prev, ...uploaded].slice(0, MAX_MOMENT_IMAGES))
      }
      if (firstError) {
        setImageHint(firstError)
        if (blobUnconfigured) setShowImageUrlInput(true)
      }
    } finally {
      setUploadingCount((prev) => Math.max(0, prev - batch.length))
    }
  }

  function handleFileInputChange(event: ChangeEvent<HTMLInputElement>) {
    if (event.target.files && event.target.files.length > 0) {
      void handleUploadFiles(event.target.files)
    }
    event.target.value = ''
  }

  function handleAddImageUrl() {
    const clean = parseHttpUrl(imageUrlDraft)
    if (!clean) {
      setImageHint('请输入有效的 HTTP 或 HTTPS 图片地址。')
      return
    }
    if (images.length >= MAX_MOMENT_IMAGES) {
      setImageHint(`最多添加 ${MAX_MOMENT_IMAGES} 张配图。`)
      return
    }
    setImages((prev) => [...prev, { url: clean }])
    setImageUrlDraft('')
    setImageHint('')
  }

  function handleRemoveImage(index: number) {
    setImages((prev) => prev.filter((_, idx) => idx !== index))
    setImageHint('')
  }

  function handleMoveImage(index: number, delta: -1 | 1) {
    setImages((prev) => {
      const target = index + delta
      if (target < 0 || target >= prev.length) return prev
      const next = [...prev]
      const [moved] = next.splice(index, 1)
      next.splice(target, 0, moved)
      return next
    })
  }

  function handleImageDragOver(event: DragEvent<HTMLDivElement>) {
    event.preventDefault()
    if (!isDraggingImages) setIsDraggingImages(true)
  }

  function handleImageDragLeave(event: DragEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setIsDraggingImages(false)
    }
  }

  function handleImageDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault()
    setIsDraggingImages(false)
    if (event.dataTransfer.files?.length) {
      void handleUploadFiles(event.dataTransfer.files)
    }
  }

  function handleClipboardImagePaste(event: ClipboardEvent<HTMLElement>) {
    const items = event.clipboardData?.items
    if (!items) return
    const pastedFiles: File[] = []
    for (const item of Array.from(items)) {
      if (item.kind === 'file' && item.type.startsWith('image/')) {
        const file = item.getAsFile()
        if (file) pastedFiles.push(file)
      }
    }
    if (pastedFiles.length > 0) {
      event.preventDefault()
      void handleUploadFiles(pastedFiles)
    }
  }

  async function handleFetchPreview(targetUrl: string, { overwrite }: { overwrite: boolean }) {
    const clean = parseHttpUrl(targetUrl)
    if (!clean) {
      if (overwrite) setPreviewHint('请先填写有效的 https:// 链接再解析。')
      return
    }
    const reqId = ++previewReqIdRef.current
    setPreviewLoading(true)
    setPreviewHint('正在解析链接标题与封面…')

    try {
      const response = await fetch('/api/moments/preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: clean }),
      })
      const payload = await response.json().catch(() => ({}))
      if (reqId !== previewReqIdRef.current) return

      if (!response.ok || !payload.preview) {
        setPreviewHint(errorMessage(payload, '解析失败，可以直接手动填写标题或封面。'))
        return
      }

      const preview = payload.preview as {
        url?: string
        title?: string
        subtitle?: string | null
        imageUrl?: string | null
      }

      const shouldReplaceTitle = overwrite || !title.trim() || Boolean(parseHttpUrl(title))
      const shouldReplaceImage = overwrite || !imageUrl.trim() || previewImgError

      if (preview.title && shouldReplaceTitle) {
        setTitle(preview.title)
      }
      if (preview.subtitle && (overwrite || !subtitle.trim())) {
        setSubtitle(preview.subtitle)
      }
      if (preview.imageUrl && shouldReplaceImage) {
        setImageUrl(preview.imageUrl)
        setPreviewImgError(false)
      }

      if (typeof payload.message === 'string' && payload.message) {
        setPreviewHint(payload.message)
      } else if (preview.imageUrl) {
        setPreviewHint('已自动填充标题与封面，可按需微调。')
      } else {
        setPreviewHint('已解析标题，目标页面未提供封面图，可手动上传或贴图。')
      }
    } catch {
      if (reqId === previewReqIdRef.current) {
        setPreviewHint('网络请求失败，可以直接手动填写标题或封面。')
      }
    } finally {
      if (reqId === previewReqIdRef.current) {
        setPreviewLoading(false)
      }
    }
  }

  async function handleCoverUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || !file.type.startsWith('image/')) return
    setUploadingCover(true)
    setPreviewHint('正在上传封面…')
    try {
      const uploadedUrl = await uploadImageFile(file)
      setImageUrl(uploadedUrl)
      setPreviewImgError(false)
      setPreviewHint('封面已上传。')
    } catch (err) {
      setPreviewHint(err instanceof Error ? err.message : '封面上传失败。')
    } finally {
      setUploadingCover(false)
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!canSubmit) return
    onError('')
    setSaving(true)

    const effectiveAttachment =
      withAttachment && hasValidAttachmentDraft
        ? {
            type,
            title:
              trimmedTitle || (resolvedDraftUrl ? fallbackAttachmentTitle(resolvedDraftUrl) : ''),
            titleEn: trimmedTitleEn,
            subtitle,
            subtitleEn,
            url: resolvedDraftUrl ?? '',
            imageUrl,
          }
        : null

    try {
      const mode = editingMoment ? 'update' : 'create'
      const response = await fetch('/api/moments', {
        method: editingMoment ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingMoment?.id,
          body,
          bodyEn,
          images,
          visibility,
          attachment: effectiveAttachment,
        }),
      })
      const payload = await response.json()
      if (!response.ok) {
        onError(
          errorMessage(payload, editingMoment ? '更新失败，请稍后重试。' : '保存失败，请稍后重试。')
        )
        return
      }

      const savedVisibility = visibility
      if (!editingMoment) {
        setBody('')
        setBodyEn('')
        setImages([])
        setImageHint('')
        setShowImageUrlInput(false)
        setImageUrlDraft('')
        setWithAttachment(false)
        clearAttachmentFields()
      }
      await onSaved(mode, savedVisibility, payload.moment as Moment | undefined).catch(() =>
        onError('片刻已保存，列表更新失败，请刷新。')
      )
    } catch {
      onError('网络连接失败，请稍后重试。')
    } finally {
      setSaving(false)
    }
  }

  function handleTextareaKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter' && canSubmit) {
      event.preventDefault()
      formRef.current?.requestSubmit()
    } else if (event.key === 'Escape' && isEditing) {
      event.preventDefault()
      onCancelEdit()
    }
  }

  const validPreviewImage = imageUrl.trim() && isHttpUrl(imageUrl) && !previewImgError

  return (
    <form ref={formRef} className="studio-form" onSubmit={submit}>
      <div className="studio-field">
        <div className="studio-field-head">
          <label htmlFor="studio-moment-body">写点什么</label>
          <span className={`studio-char-count${remainingWarning ? ' is-warn' : ''}`}>
            {body.length} / {MAX_BODY_LENGTH}
          </span>
        </div>
        <textarea
          id="studio-moment-body"
          ref={textareaRef}
          value={body}
          onChange={(event) => setBody(event.target.value)}
          onKeyDown={handleTextareaKeyDown}
          onPaste={handleClipboardImagePaste}
          maxLength={MAX_BODY_LENGTH}
          rows={5}
          placeholder="此刻，在想什么？（支持直接 Ctrl/⌘+V 粘贴图片）"
        />
      </div>

      <div className="studio-field">
        <div className="studio-field-head">
          <label htmlFor="studio-moment-body-en">英文版本（可选）</label>
          <span
            className={`studio-char-count${bodyEn.length >= MAX_BODY_LENGTH - 300 ? ' is-warn' : ''}`}
          >
            {bodyEn.length} / {MAX_BODY_LENGTH}
          </span>
        </div>
        <textarea
          id="studio-moment-body-en"
          value={bodyEn}
          onChange={(event) => setBodyEn(event.target.value)}
          maxLength={MAX_BODY_LENGTH}
          rows={4}
          placeholder="English version for /en/moments"
        />
      </div>

      <div
        className={`studio-images-box${isDraggingImages ? ' is-dragging' : ''}`}
        onDragOver={handleImageDragOver}
        onDragLeave={handleImageDragLeave}
        onDrop={handleImageDrop}
        onPaste={handleClipboardImagePaste}
      >
        <div className="studio-images-head">
          <div className="studio-images-title">
            <strong>配图</strong>
            <small>
              {images.length > 0
                ? `已添加 ${images.length} / ${MAX_MOMENT_IMAGES} 张 · 无需标题`
                : '支持多图上传、拖拽或粘贴截图（最多 9 张，无需标题）'}
            </small>
          </div>
          <div className="studio-images-actions">
            <input
              ref={imageInputRef}
              type="file"
              accept="image/*"
              multiple
              hidden
              onChange={handleFileInputChange}
            />
            <button
              type="button"
              className="studio-secondary studio-compact-btn"
              disabled={images.length >= MAX_MOMENT_IMAGES || uploadingCount > 0}
              onClick={() => imageInputRef.current?.click()}
            >
              {uploadingCount > 0 ? `上传中 (${uploadingCount})…` : '上传图片'}
            </button>
            <button
              type="button"
              className="studio-text-action"
              onClick={() => setShowImageUrlInput((prev) => !prev)}
            >
              {showImageUrlInput ? '收起链接' : '贴图片链接'}
            </button>
          </div>
        </div>

        {showImageUrlInput && (
          <div className="studio-inline-input-row">
            <input
              type="url"
              value={imageUrlDraft}
              onChange={(event) => setImageUrlDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  handleAddImageUrl()
                }
              }}
              placeholder="粘贴公开图片 URL（https://…）"
            />
            <button
              type="button"
              className="studio-secondary studio-compact-btn"
              disabled={!imageUrlDraft.trim() || images.length >= MAX_MOMENT_IMAGES}
              onClick={handleAddImageUrl}
            >
              添加
            </button>
          </div>
        )}

        {imageHint && <p className="studio-inline-hint">{imageHint}</p>}

        {(images.length > 0 || uploadingCount > 0) && (
          <div className="studio-image-grid">
            {images.map((item, index) => (
              <div className="studio-image-thumb" key={`${item.url}-${index}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.url} alt={item.alt || ''} referrerPolicy="no-referrer" />
                <div className="studio-image-thumb-controls">
                  {images.length > 1 && (
                    <div className="studio-image-order">
                      <button
                        type="button"
                        aria-label="前移图片"
                        disabled={index === 0}
                        onClick={() => handleMoveImage(index, -1)}
                      >
                        ‹
                      </button>
                      <button
                        type="button"
                        aria-label="后移图片"
                        disabled={index === images.length - 1}
                        onClick={() => handleMoveImage(index, 1)}
                      >
                        ›
                      </button>
                    </div>
                  )}
                  <button
                    type="button"
                    className="studio-image-remove"
                    aria-label="移除图片"
                    onClick={() => handleRemoveImage(index)}
                  >
                    ×
                  </button>
                </div>
              </div>
            ))}
            {Array.from({ length: uploadingCount }).map((_, idx) => (
              <div className="studio-image-thumb is-uploading" key={`uploading-${idx}`}>
                <span>上传中…</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="studio-attachment-box">
        <button
          type="button"
          role="switch"
          aria-checked={withAttachment}
          className={`studio-switch-row${withAttachment ? ' is-on' : ''}`}
          onClick={() => setWithAttachment((prev) => !prev)}
        >
          <span className="studio-switch-copy">
            <strong>附加书影音或链接卡片</strong>
            <small>贴入链接自动读取标题与封面，附带电影、音乐、书籍或网页卡片</small>
          </span>
          <span className="studio-switch-track" aria-hidden="true">
            <span className="studio-switch-thumb" />
          </span>
        </button>

        {withAttachment && (
          <div className="studio-attachment-fields">
            <div className="studio-attachment-type-bar">
              <div
                className="studio-segmented studio-type-pills"
                role="group"
                aria-label="卡片类型"
              >
                {attachmentOptions.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    className="studio-seg-btn"
                    aria-pressed={type === option.value}
                    onClick={() => setType(option.value)}
                  >
                    <AttachmentMiniIcon type={option.value} />
                    <span>{option.label}</span>
                  </button>
                ))}
              </div>
              {hasAttachmentDraft && (
                <button
                  type="button"
                  className="studio-text-action"
                  onClick={clearAttachmentFields}
                >
                  清空卡片
                </button>
              )}
            </div>

            <div className="studio-field">
              <label htmlFor="studio-attachment-url">
                <span>跳转链接（粘贴链接可自动解析标题与封面）</span>
              </label>
              <div className="studio-inline-input-row">
                <input
                  id="studio-attachment-url"
                  type="url"
                  value={url}
                  onChange={(event) => setUrl(event.target.value)}
                  onBlur={() => {
                    if (
                      parseHttpUrl(url) &&
                      !previewLoading &&
                      (!title.trim() || Boolean(parseHttpUrl(title)) || !imageUrl.trim())
                    ) {
                      void handleFetchPreview(url, { overwrite: false })
                    }
                  }}
                  onPaste={(event) => {
                    const pasted = event.clipboardData.getData('text').trim()
                    if (parseHttpUrl(pasted)) {
                      void handleFetchPreview(pasted, { overwrite: false })
                    }
                  }}
                  placeholder="https://…"
                />
                <button
                  type="button"
                  className="studio-secondary studio-compact-btn"
                  disabled={previewLoading || !isHttpUrl(url)}
                  onClick={() => void handleFetchPreview(url, { overwrite: true })}
                >
                  {previewLoading ? '解析中…' : '自动解析'}
                </button>
              </div>
              {previewHint && <p className="studio-inline-hint">{previewHint}</p>}
            </div>

            <div className="studio-field-grid">
              <label>
                <span>标题（已填链接可留空自动兜底）</span>
                <input
                  type="text"
                  value={title}
                  maxLength={160}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder={activeOption.placeholder}
                />
              </label>
              <label>
                <span>英文标题（可选）</span>
                <input
                  type="text"
                  value={titleEn}
                  maxLength={160}
                  onChange={(event) => setTitleEn(event.target.value)}
                  placeholder="English title"
                />
              </label>
              <label>
                <span>补充说明</span>
                <input
                  type="text"
                  value={subtitle}
                  maxLength={240}
                  onChange={(event) => setSubtitle(event.target.value)}
                  placeholder="导演、音乐人或一句注释"
                />
              </label>
              <label>
                <span>英文说明（可选）</span>
                <input
                  type="text"
                  value={subtitleEn}
                  maxLength={240}
                  onChange={(event) => setSubtitleEn(event.target.value)}
                  placeholder="English note"
                />
              </label>
              <div className="studio-field studio-span-full">
                <label htmlFor="studio-attachment-cover">
                  <span>封面图片地址（可选，也可上传自定义封面）</span>
                </label>
                <div className="studio-inline-input-row">
                  <input
                    id="studio-attachment-cover"
                    type="url"
                    value={imageUrl}
                    onChange={(event) => setImageUrl(event.target.value)}
                    placeholder="自动解析或填写公开图片 URL"
                  />
                  <input
                    ref={coverInputRef}
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={handleCoverUpload}
                  />
                  <button
                    type="button"
                    className="studio-secondary studio-compact-btn"
                    disabled={uploadingCover}
                    onClick={() => coverInputRef.current?.click()}
                  >
                    {uploadingCover ? '上传中…' : '上传封面'}
                  </button>
                </div>
                {imageUrl.trim() && isHttpUrl(imageUrl) && previewImgError && (
                  <p className="studio-inline-hint is-error">
                    这个封面地址无法作为图片显示（可能是网页地址而非图片直链），可点上方「自动解析」或「上传封面」。
                  </p>
                )}
              </div>
            </div>

            {previewTitle && (
              <div className="studio-preview-wrap">
                <span className="studio-preview-label">卡片预览</span>
                <div className={`moment-attachment studio-preview-card ${type}`}>
                  {validPreviewImage ? (
                    <Image
                      unoptimized
                      width={82}
                      height={98}
                      className="moment-attachment-image"
                      src={imageUrl.trim()}
                      alt=""
                      onError={() => setPreviewImgError(true)}
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <span className={`moment-attachment-mark ${type}`} aria-hidden="true">
                      <AttachmentPreviewIcon type={type} />
                    </span>
                  )}
                  <span className="moment-attachment-copy">
                    <span className="moment-attachment-label">{attachmentLabels[type]}</span>
                    <strong>{previewTitle}</strong>
                    {subtitle.trim() && <span>{subtitle.trim()}</span>}
                  </span>
                  {resolvedDraftUrl && (
                    <svg viewBox="0 0 20 20" aria-hidden="true" className="moment-external-icon">
                      <path d="M11 3h6v6M17 3 9 11" />
                      <path d="M15 11v5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5" />
                    </svg>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="studio-form-footer">
        <div className="studio-visibility-control">
          <div className="studio-segmented" role="group" aria-label="可见范围">
            <button
              type="button"
              className="studio-seg-btn"
              aria-pressed={visibility === 'public'}
              onClick={() => setVisibility('public')}
            >
              <svg viewBox="0 0 20 20" aria-hidden="true" className="studio-seg-icon">
                <circle cx="10" cy="10" r="7" />
                <path d="M3.5 10h13M10 3a10 10 0 0 1 0 14M10 3a10 10 0 0 0 0 14" />
              </svg>
              <span>公开</span>
            </button>
            <button
              type="button"
              className="studio-seg-btn"
              aria-pressed={visibility === 'private'}
              onClick={() => setVisibility('private')}
            >
              <svg viewBox="0 0 20 20" aria-hidden="true" className="studio-seg-icon">
                <rect x="4.5" y="9" width="11" height="8" rx="2" />
                <path d="M7 9V6.8a3 3 0 0 1 6 0V9" />
              </svg>
              <span>仅自己</span>
            </button>
          </div>
          <span className="studio-shortcut-hint">
            {isEditing ? 'Ctrl / ⌘ + Enter 快速保存 · Esc 取消' : 'Ctrl / ⌘ + Enter 快速发布'}
          </span>
        </div>

        <button className="studio-primary" type="submit" disabled={!canSubmit}>
          {saving
            ? '正在保存…'
            : isUploading
              ? '图片上传中…'
              : isEditing
                ? '保存修改'
                : visibility === 'private'
                  ? '私密记录'
                  : '发布片刻'}
        </button>
      </div>
    </form>
  )
}

function RecentMomentsPanel({
  moments,
  editingId,
  onEdit,
  onCancelEdit,
  onDelete,
  onError,
  onStartWriting,
}: {
  moments: Moment[]
  editingId: string | null
  onEdit: (moment: Moment) => void
  onCancelEdit: () => void
  onDelete: (id: string) => Promise<void>
  onError: (message: string) => void
  onStartWriting: () => void
}) {
  const [filter, setFilter] = useState<MomentFilter>('all')
  const [confirmingId, setConfirmingId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const counts = useMemo(() => {
    let pub = 0
    let priv = 0
    for (const item of moments) {
      if (item.visibility === 'public') pub += 1
      else priv += 1
    }
    return { all: moments.length, public: pub, private: priv }
  }, [moments])

  const filteredMoments = useMemo(() => {
    if (filter === 'all') return moments
    return moments.filter((item) => item.visibility === filter)
  }, [filter, moments])

  async function confirmDelete(id: string) {
    if (deletingId) return
    setDeletingId(id)
    try {
      await onDelete(id)
      setConfirmingId(null)
    } catch (err) {
      onError(err instanceof Error ? err.message : '删除失败。')
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <section className="studio-panel studio-recent">
      <div className="studio-panel-heading">
        <div>
          <h3>最近的片刻</h3>
          <p>私密内容仅在这个工作台里显示。</p>
        </div>
        {moments.length > 0 && (
          <div className="studio-segmented" role="group" aria-label="筛选片刻可见性">
            {(
              [
                ['all', `全部 ${counts.all}`],
                ['public', `公开 ${counts.public}`],
                ['private', `仅自己 ${counts.private}`],
              ] as Array<[MomentFilter, string]>
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                className="studio-seg-btn"
                aria-pressed={filter === value}
                onClick={() => setFilter(value)}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </div>

      {filteredMoments.length ? (
        <ul className="studio-moment-list">
          {filteredMoments.map((moment) => {
            const isConfirming = confirmingId === moment.id
            const isDeleting = deletingId === moment.id
            const isEditingRow = editingId === moment.id
            return (
              <li
                key={moment.id}
                className={isConfirming ? 'is-confirming' : isEditingRow ? 'is-editing' : undefined}
              >
                <div className="studio-moment-main">
                  <div className="studio-moment-meta">
                    <span className={`studio-visibility ${moment.visibility}`}>
                      {moment.visibility === 'public' ? '公开' : '仅自己'}
                    </span>
                    {moment.images.length > 0 && (
                      <span className="studio-attachment-tag">{moment.images.length} 张图</span>
                    )}
                    {moment.attachment_type && (
                      <span className="studio-attachment-tag">
                        {attachmentLabels[moment.attachment_type]}
                      </span>
                    )}
                    {isEditingRow && <span className="studio-editing-tag">编辑中</span>}
                    <time dateTime={moment.created_at}>{formatTime(moment.created_at)}</time>
                  </div>
                  {moment.body && <p className="studio-moment-body">{moment.body}</p>}
                  {moment.images.length > 0 && (
                    <div className="studio-moment-thumbs">
                      {moment.images.slice(0, 4).map((img, idx) => (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          key={`${img.url}-${idx}`}
                          src={img.url}
                          alt={img.alt || ''}
                          referrerPolicy="no-referrer"
                        />
                      ))}
                      {moment.images.length > 4 && (
                        <span className="studio-moment-thumbs-more">
                          +{moment.images.length - 4}
                        </span>
                      )}
                    </div>
                  )}
                  {moment.attachment_title && (
                    <div className="studio-moment-attachment-line">
                      <strong>{moment.attachment_title}</strong>
                      {moment.attachment_subtitle && <span>· {moment.attachment_subtitle}</span>}
                    </div>
                  )}
                </div>
                <div className="studio-moment-actions">
                  {isConfirming ? (
                    <>
                      <button
                        type="button"
                        className="studio-confirm-delete"
                        disabled={isDeleting}
                        onClick={() => confirmDelete(moment.id)}
                      >
                        {isDeleting ? '删除中…' : '确认删除'}
                      </button>
                      <button
                        type="button"
                        className="studio-cancel-delete"
                        disabled={isDeleting}
                        onClick={() => setConfirmingId(null)}
                      >
                        取消
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        className="studio-edit"
                        type="button"
                        onClick={() => {
                          setConfirmingId(null)
                          if (isEditingRow) onCancelEdit()
                          else onEdit(moment)
                        }}
                      >
                        {isEditingRow ? '取消编辑' : '编辑'}
                      </button>
                      <button
                        className="studio-delete"
                        type="button"
                        onClick={() => setConfirmingId(moment.id)}
                      >
                        删除
                      </button>
                    </>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      ) : moments.length === 0 ? (
        <div className="studio-empty">
          <p>还没有片刻，记下此刻的一个想法吧。</p>
          <button type="button" className="studio-secondary" onClick={onStartWriting}>
            去写第一条
          </button>
        </div>
      ) : (
        <p className="studio-state">当前筛选下还没有片刻。</p>
      )}
    </section>
  )
}

function RecentEventsPanel({
  events,
  days,
  scope,
  selfVisitorIds,
  loading,
}: {
  events: AnalyticsEvent[]
  days: DaysRange
  scope: AnalyticsScope
  selfVisitorIds: string[]
  loading: boolean
}) {
  const [filter, setFilter] = useState<EventFilter>('all')
  const [expanded, setExpanded] = useState(false)
  const selfVisitorSet = useMemo(
    () => new Set(selfVisitorIds.map((id) => id.toLowerCase())),
    [selfVisitorIds]
  )

  const counts = useMemo(() => {
    const map: Record<EventFilter, number> = {
      all: events.length,
      page_view: 0,
      page_time: 0,
      click: 0,
      newsletter_submit: 0,
    }
    for (const item of events) {
      map[item.event_type] += 1
    }
    return map
  }, [events])

  const filteredEvents = useMemo(() => {
    if (filter === 'all') return events
    return events.filter((event) => event.event_type === filter)
  }, [events, filter])

  const visibleEvents = expanded ? filteredEvents : filteredEvents.slice(0, INITIAL_EVENTS_COUNT)
  const hiddenCount = filteredEvents.length - visibleEvents.length

  return (
    <section className="studio-panel studio-events">
      <div className="studio-panel-heading">
        <div>
          <h3>最近的访客动作</h3>
          <p>最近 {days} 天最多展示 100 条，访客无需登录，不采集 IP 地址或邮箱内容。</p>
        </div>
        {events.length > 0 && (
          <div
            className="studio-segmented studio-event-filters"
            role="group"
            aria-label="筛选访客动作类型"
          >
            {eventFilterOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                className="studio-seg-btn"
                aria-pressed={filter === option.value}
                onClick={() => {
                  setFilter(option.value)
                  setExpanded(false)
                }}
              >
                <span>{option.label}</span>
                <small>{counts[option.value]}</small>
              </button>
            ))}
          </div>
        )}
      </div>

      {loading ? (
        <p className="studio-state">记录载入中…</p>
      ) : visibleEvents.length ? (
        <>
          <div className="studio-event-list">
            {visibleEvents.map((event) => {
              const isSelf = selfVisitorSet.has(event.visitor_id.toLowerCase())
              return (
                <article key={event.id}>
                  <span className={`studio-event-badge is-${event.event_type}`}>
                    {eventLabels[event.event_type]}
                  </span>
                  <span
                    className={`studio-visitor${isSelf ? ' is-self' : ''}`}
                    title={isSelf ? `站长本人 ${event.visitor_id}` : `访客 ${event.visitor_id}`}
                  >
                    {isSelf ? '我自己' : event.visitor_id.slice(0, 8)}
                  </span>
                  <span className="studio-event-detail">
                    <Link href={event.path} className="studio-event-path">
                      {event.path}
                    </Link>
                    {event.event_type === 'page_time' && (
                      <span className="studio-event-extra">
                        · {formatDuration(event.duration_ms || 0)}
                      </span>
                    )}
                    {event.event_type !== 'page_time' && event.target && (
                      <span className="studio-event-extra">· {event.target}</span>
                    )}
                  </span>
                  <time dateTime={event.created_at}>{formatTime(event.created_at)}</time>
                </article>
              )
            })}
          </div>
          {(hiddenCount > 0 || (expanded && filteredEvents.length > INITIAL_EVENTS_COUNT)) && (
            <div className="studio-list-more">
              <button
                type="button"
                className="studio-secondary"
                onClick={() => setExpanded((prev) => !prev)}
              >
                {expanded
                  ? '收起记录'
                  : `展开其余 ${hiddenCount} 条记录（共 ${filteredEvents.length} 条）`}
              </button>
            </div>
          )}
        </>
      ) : (
        <p className="studio-state">
          {events.length === 0
            ? scope === 'real'
              ? '暂无真实访客记录（可切换到「全部原始」查看被过滤的记录）。'
              : '还没有访客记录。'
            : '该分类下暂无访客记录。'}
        </p>
      )}
    </section>
  )
}

function AttachmentMiniIcon({ type }: { type: AttachmentType }) {
  if (type === 'film') {
    return (
      <svg viewBox="0 0 20 20" aria-hidden="true" className="studio-seg-icon">
        <rect x="3" y="5" width="14" height="10" rx="2" />
        <path d="M8.5 8v4l3.5-2z" />
      </svg>
    )
  }
  if (type === 'music') {
    return (
      <svg viewBox="0 0 20 20" aria-hidden="true" className="studio-seg-icon">
        <path d="M8 14.5V6l8-1.8v8.5" />
        <circle cx="6.2" cy="14.5" r="1.8" />
        <circle cx="14.2" cy="12.8" r="1.8" />
      </svg>
    )
  }
  if (type === 'book') {
    return (
      <svg viewBox="0 0 20 20" aria-hidden="true" className="studio-seg-icon">
        <path d="M10 5.5C8 4.2 5.4 4 3 4.7v10.5c2.4-.7 5-.5 7 .8 2-1.3 4.6-1.5 7-.8V4.7c-2.4-.7-5-.5-7 .8Z" />
        <path d="M10 5.5v10.5" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className="studio-seg-icon">
      <path d="M8 12 12 8" />
      <path d="M7.5 14.2 6 15.7a3 3 0 0 1-4.2-4.2L4.8 8.5a3 3 0 0 1 4.2 0" />
      <path d="m12.5 5.8 1.5-1.5a3 3 0 1 1 4.2 4.2l-3 3a3 3 0 0 1-4.2 0" />
    </svg>
  )
}

function AttachmentPreviewIcon({ type }: { type: AttachmentType }) {
  if (type === 'film') {
    return (
      <svg viewBox="0 0 32 32">
        <path d="M5 9.5h22v17H5z" />
        <path d="m5 9.5 4-5 7 5 4-5 7 5" />
        <path d="M12 15v6l6-3z" />
      </svg>
    )
  }
  if (type === 'music') {
    return (
      <svg viewBox="0 0 32 32">
        <path d="M19 6v17.2a4.2 4.2 0 1 1-2.5-3.8V10l10-2v12.2a4.2 4.2 0 1 1-2.5-3.8V6.5z" />
      </svg>
    )
  }
  if (type === 'book') {
    return (
      <svg viewBox="0 0 32 32">
        <path d="M16 9.3c-3.2-2.7-7.3-3.2-11-2.2v17c3.8-1 7.8-.5 11 2.2 3.2-2.7 7.2-3.2 11-2.2v-17c-3.7-1-7.8-.5-11 2.2z" />
        <path d="M16 9.5v16.7" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 32 32">
      <path d="M12 20 20 12" />
      <path d="M10.2 22.4 8 24.6a5 5 0 0 1-7-7l6-6a5 5 0 0 1 7.1 0" transform="translate(3 0)" />
      <path d="m21.8 9.6 2.2-2.2a5 5 0 0 1 7 7l-6 6a5 5 0 0 1-7.1 0" transform="translate(-3 0)" />
    </svg>
  )
}
