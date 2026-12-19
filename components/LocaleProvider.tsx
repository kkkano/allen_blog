'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { useRouter } from 'next/navigation'
import {
  LOCALE_COOKIE,
  detectLocaleFromSignals,
  getMessages,
  type Locale,
  type Messages,
} from '@/lib/i18n'

type LocaleContextValue = {
  locale: Locale
  t: Messages
  setLocale: (next: Locale) => void
  toggleLocale: () => void
}

const LocaleContext = createContext<LocaleContextValue>({
  locale: 'zh',
  t: getMessages('zh'),
  setLocale: () => {},
  toggleLocale: () => {},
})

function writeLocaleCookie(locale: Locale) {
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`
}

function hasLocaleCookie() {
  return document.cookie.split(';').some((item) => item.trim().startsWith(`${LOCALE_COOKIE}=`))
}

export function LocaleProvider({
  initialLocale,
  children,
}: {
  initialLocale: Locale
  children: ReactNode
}) {
  const router = useRouter()
  const [locale, setLocaleState] = useState<Locale>(initialLocale)

  useEffect(() => {
    setLocaleState(initialLocale)
  }, [initialLocale])

  useEffect(() => {
    document.documentElement.lang = locale === 'en' ? 'en' : 'zh-CN'
  }, [locale])

  useEffect(() => {
    if (hasLocaleCookie()) return
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
      const acceptLanguage = navigator.languages?.join(',') || navigator.language || null
      const detected = detectLocaleFromSignals({ acceptLanguage, timezone: tz })
      writeLocaleCookie(detected)
      if (detected !== initialLocale) {
        setLocaleState(detected)
        router.refresh()
      }
    } catch {
      // Ignore environments without Intl timezone support.
    }
  }, [initialLocale, router])

  const setLocale = useCallback(
    (next: Locale) => {
      if (next === locale) return
      writeLocaleCookie(next)
      setLocaleState(next)
      router.refresh()
    },
    [locale, router]
  )

  const toggleLocale = useCallback(() => {
    setLocale(locale === 'zh' ? 'en' : 'zh')
  }, [locale, setLocale])

  const value = useMemo(
    () => ({
      locale,
      t: getMessages(locale),
      setLocale,
      toggleLocale,
    }),
    [locale, setLocale, toggleLocale]
  )

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
}

export function useLocale() {
  return useContext(LocaleContext)
}
