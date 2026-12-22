export const VISITOR_STORAGE_KEY = 'allen_visitor_id'
export const VISITOR_COOKIE_NAME = 'allen_visitor_id'
export const ADMIN_IGNORE_STORAGE_KEY = 'allen_analytics_ignore'

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

// Known search crawlers, AI fetchers, social link previews, headless browsers, and HTTP clients.
// Intentionally avoids matching normal in-app browsers such as MicroMessenger (WeChat).
const BOT_USER_AGENT_PATTERN =
  /(?:googlebot|bingbot|bingpreview|baiduspider|yandex(?:bot|images|mobilebot|accessibilitybot)?|duckduckbot|sogou|360spider|bytespider|petalbot|applebot|gptbot|claudebot|anthropic-ai|oai-searchbot|perplexitybot|ccbot|amazonbot|meta-externalagent|meta-externalfetcher|ahrefsbot|semrushbot|mj12bot|dotbot|seznambot|rogerbot|exabot|blexbot|screaming frog|slurp|mediapartners-google|adsbot|facebookexternalhit|facebot|twitterbot|slackbot|discordbot|telegrambot|whatsapp|linkedinbot|pinterestbot|skypeuripreview|embedly|quora link preview|vkshare|archive\.org_bot|headlesschrome|phantomjs|playwright|puppeteer|selenium|webdriver|chrome-lighthouse|lighthouse|pagespeed|gtmetrix|pingdom|uptimerobot|statuscake|datadog|newrelic|crawler|spider|scraper|curl\/|wget\/|python-requests|python-urllib|httpx|aiohttp|go-http-client|scrapy|node-fetch|undici|axios\/|okhttp|apache-httpclient|libwww-perl)/i

export function isValidVisitorId(value: string | null | undefined): value is string {
  return Boolean(value && UUID_PATTERN.test(value.trim()))
}

export function isBotUserAgent(userAgent: string | null | undefined): boolean {
  const ua = (userAgent || '').trim()
  if (ua.length < 10) return true
  return BOT_USER_AGENT_PATTERN.test(ua)
}

export function isPrefetchRequest(headers: Headers): boolean {
  const values = [
    headers.get('sec-purpose'),
    headers.get('purpose'),
    headers.get('x-purpose'),
    headers.get('x-moz'),
  ]
  return values.some((value) => Boolean(value && /(?:prefetch|prerender|preview)/i.test(value)))
}

export function isAutomatedBrowserClient(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return true
  if (navigator.webdriver) return true
  if (typeof document !== 'undefined' && (document.visibilityState as string) === 'prerender') {
    return true
  }
  const hostname = window.location.hostname
  if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]') {
    return true
  }
  return isBotUserAgent(navigator.userAgent)
}
