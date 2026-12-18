import { NextResponse } from 'next/server'
import siteMetadata from '@/data/siteMetadata'

export const dynamic = 'force-dynamic'

const provider = siteMetadata.newsletter?.provider
const buttondownApiRoute = 'https://api.buttondown.email/v1/subscribers'
const siteMetadataButtondownUsername = (
  siteMetadata.newsletter as { buttondownUsername?: string } | undefined
)?.buttondownUsername
const buttondownUsername =
  process.env.NEXT_PUBLIC_BUTTONDOWN_USERNAME?.trim() || siteMetadataButtondownUsername?.trim()
const buttondownEmbedRoute = buttondownUsername
  ? `https://buttondown.com/api/emails/embed-subscribe/${buttondownUsername}`
  : null
const fallbackUrl =
  process.env.NEXT_PUBLIC_NEWSLETTER_FALLBACK_URL?.trim() ||
  (buttondownUsername ? `https://buttondown.com/${buttondownUsername}` : undefined) ||
  (siteMetadata.email
    ? `mailto:${siteMetadata.email}?subject=${encodeURIComponent('Newsletter Subscription')}`
    : undefined)

function hasApiKey() {
  return Boolean(process.env.BUTTONDOWN_API_KEY)
}

function canUseEmbedMode() {
  return Boolean(buttondownEmbedRoute)
}

function getProviderConfigError() {
  if (!provider) {
    return 'Newsletter provider is disabled.'
  }

  if (provider !== 'buttondown') {
    return `Newsletter provider "${provider}" is not supported by this route.`
  }

  if (!hasApiKey() && !canUseEmbedMode()) {
    return 'Newsletter is not configured yet. Missing BUTTONDOWN_API_KEY or NEXT_PUBLIC_BUTTONDOWN_USERNAME.'
  }

  return null
}

function toErrorResponse(error: string, status = 503) {
  return NextResponse.json({ error, fallbackUrl }, { status })
}

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

function providerError(status: number, code?: string) {
  if (status === 409 || code === 'email_already_exists' || code === 'subscriber_already_exists') {
    return toErrorResponse('这个邮箱已有订阅记录，请查看此前的确认邮件。', 409)
  }

  if (code === 'newsletter_not_accepting_subscribers') {
    return toErrorResponse('目前暂时无法接收新订阅，请稍后再试。', 503)
  }

  if (code === 'email_invalid' || code === 'email_empty') {
    return toErrorResponse('请检查邮箱地址。', 400)
  }

  if (status === 429) {
    return toErrorResponse('请求过于频繁，请稍后再试。', 429)
  }

  if (status === 400 || status === 422) {
    return toErrorResponse('订阅请求未通过，请检查邮箱或前往订阅页继续。', 400)
  }

  return toErrorResponse(
    '订阅服务暂时不可用，请稍后再试。',
    status === 401 || status === 403 ? 503 : 502
  )
}

function subscriptionResponse(confirmed: boolean) {
  return NextResponse.json(
    {
      message: confirmed ? '订阅已确认。' : '申请已提交，请点击邮件里的链接确认订阅。',
    },
    { status: 201 }
  )
}

function parseEmbedStatus(html: string) {
  const authBlockMatch = html.match(
    /<script id="subscriber_facing_authentication" type="application\/json">([\s\S]*?)<\/script>/i
  )

  if (!authBlockMatch) {
    return null
  }

  try {
    const payload = JSON.parse(authBlockMatch[1])
    return typeof payload?.status === 'string' ? payload.status : null
  } catch {
    return null
  }
}

async function subscribeViaApi(email: string) {
  const response = await fetch(buttondownApiRoute, {
    method: 'POST',
    headers: {
      Authorization: `Token ${process.env.BUTTONDOWN_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email_address: email }),
    cache: 'no-store',
  })

  const subscriber = await response.json().catch(() => null)
  if (!response.ok) {
    return providerError(response.status, subscriber?.code)
  }

  if (subscriber?.type === 'unactivated' || subscriber?.type === 'regular') {
    return subscriptionResponse(subscriber.type === 'regular')
  }

  return toErrorResponse('暂时无法确认订阅状态，请前往订阅页查看。', 502)
}

async function subscribeViaEmbed(email: string) {
  if (!buttondownEmbedRoute) {
    return toErrorResponse('Newsletter is not configured yet.', 503)
  }

  const response = await fetch(buttondownEmbedRoute, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({ email }),
    cache: 'no-store',
  })

  const html = await response.text()
  const embedStatus = parseEmbedStatus(html)

  if (
    response.ok &&
    (embedStatus === 'email_address_confirmed' || embedStatus === 'email_address_unconfirmed')
  ) {
    return subscriptionResponse(embedStatus === 'email_address_confirmed')
  }

  // A browser challenge or unrecognized HTML cannot confirm a subscription.
  if (response.ok || response.status === 400) {
    return toErrorResponse('请前往订阅页完成验证。', 422)
  }

  return providerError(response.status)
}

export async function GET() {
  const configError = getProviderConfigError()

  if (configError) {
    return toErrorResponse(configError, 503)
  }

  return NextResponse.json(
    {
      message: 'Newsletter service is ready.',
      provider,
      mode: hasApiKey() ? 'api' : 'embed',
      formAction: hasApiKey() ? undefined : buttondownEmbedRoute,
      fallbackUrl,
    },
    { status: 200 }
  )
}

export async function POST(request: Request) {
  const configError = getProviderConfigError()

  if (configError) {
    return toErrorResponse(configError, 503)
  }

  let payload: { email?: string }

  try {
    payload = await request.json()
  } catch {
    return toErrorResponse('Request body must be valid JSON.', 400)
  }

  const email = typeof payload?.email === 'string' ? payload.email.trim() : ''
  if (!email) {
    return toErrorResponse('请输入邮箱地址。', 400)
  }

  if (!isValidEmail(email)) {
    return toErrorResponse('请检查邮箱地址。', 400)
  }

  try {
    return await (hasApiKey() ? subscribeViaApi(email) : subscribeViaEmbed(email))
  } catch {
    return toErrorResponse('暂时无法连接订阅服务，请稍后再试。', 502)
  }
}
