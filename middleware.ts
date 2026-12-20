import { NextResponse, type NextRequest } from 'next/server'
import {
  LOCALE_COOKIE,
  detectLocaleFromSignals,
  isLocale,
  localizePath,
  stripLocalePrefix,
} from '@/lib/i18n'

const COOKIE_MAX_AGE = 60 * 60 * 24 * 365

export function middleware(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl

  // Skip studio, API, and Next.js RSC / prefetch requests so static routes stay cacheable.
  if (
    pathname === '/studio' ||
    pathname.startsWith('/studio/') ||
    request.headers.get('rsc') === '1' ||
    request.headers.has('next-router-prefetch')
  ) {
    return NextResponse.next()
  }

  // Handle explicit ?lang=zh|en links by setting cookie and redirecting to clean static URL.
  const queryLang = searchParams.get('lang')
  if (isLocale(queryLang)) {
    const cleanUrl = request.nextUrl.clone()
    cleanUrl.searchParams.delete('lang')
    cleanUrl.pathname = localizePath(stripLocalePrefix(pathname), queryLang)
    const response = NextResponse.redirect(cleanUrl, 307)
    response.cookies.set(LOCALE_COOKIE, queryLang, {
      path: '/',
      maxAge: COOKIE_MAX_AGE,
      sameSite: 'lax',
    })
    return response
  }

  // Already on /en/*: serve static English page directly.
  if (pathname === '/en' || pathname.startsWith('/en/')) {
    return NextResponse.next()
  }

  // First-time English visitor with no locale cookie: redirect once to /en/* and remember preference.
  const cookieLang = request.cookies.get(LOCALE_COOKIE)?.value
  if (!isLocale(cookieLang)) {
    const detected = detectLocaleFromSignals({
      acceptLanguage: request.headers.get('accept-language'),
      timezone: request.headers.get('x-vercel-ip-timezone'),
    })
    if (detected === 'en') {
      const targetUrl = request.nextUrl.clone()
      targetUrl.pathname = localizePath(pathname, 'en')
      const response = NextResponse.redirect(targetUrl, 307)
      response.cookies.set(LOCALE_COOKIE, 'en', {
        path: '/',
        maxAge: COOKIE_MAX_AGE,
        sameSite: 'lax',
      })
      return response
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|static|favicon.ico|.*\\..*).*)'],
}
