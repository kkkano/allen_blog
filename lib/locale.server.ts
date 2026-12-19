import { cookies, headers } from 'next/headers'
import {
  LOCALE_COOKIE,
  LOCALE_HEADER,
  detectLocaleFromSignals,
  isLocale,
  type Locale,
} from '@/lib/i18n'

export async function getLocale(): Promise<Locale> {
  const headerStore = await headers()
  const fromHeader = headerStore.get(LOCALE_HEADER)
  if (isLocale(fromHeader)) return fromHeader

  const cookieStore = await cookies()
  const fromCookie = cookieStore.get(LOCALE_COOKIE)?.value
  if (isLocale(fromCookie)) return fromCookie

  return detectLocaleFromSignals({
    acceptLanguage: headerStore.get('accept-language'),
    timezone: headerStore.get('x-vercel-ip-timezone'),
  })
}
