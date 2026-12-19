import { NextResponse, type NextRequest } from 'next/server'
import {
  LOCALE_COOKIE,
  LOCALE_HEADER,
  detectLocaleFromSignals,
  isLocale,
  type Locale,
} from '@/lib/i18n'

export function middleware(request: NextRequest) {
  const queryLang = request.nextUrl.searchParams.get('lang')
  const cookieLang = request.cookies.get(LOCALE_COOKIE)?.value

  let locale: Locale
  let shouldSetCookie = false

  if (isLocale(queryLang)) {
    locale = queryLang
    shouldSetCookie = true
  } else if (isLocale(cookieLang)) {
    locale = cookieLang
  } else {
    locale = detectLocaleFromSignals({
      acceptLanguage: request.headers.get('accept-language'),
      timezone: request.headers.get('x-vercel-ip-timezone'),
    })
  }

  const requestHeaders = new Headers(request.headers)
  requestHeaders.set(LOCALE_HEADER, locale)

  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  })

  if (shouldSetCookie) {
    response.cookies.set(LOCALE_COOKIE, locale, {
      path: '/',
      maxAge: 60 * 60 * 24 * 365,
      sameSite: 'lax',
    })
  }

  return response
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|static|favicon.ico|.*\\..*).*)'],
}
