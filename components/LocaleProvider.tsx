'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, type ReactNode } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import {
  LOCALE_COOKIE,
  getLocaleFromPathname,
  getMessages,
  localizePath,
  stripLocalePrefix,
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

export function LocaleProvider({ children }: { children: ReactNode }) {
  const router = useRouter()
  const pathname = usePathname() || '/'
  const locale = getLocaleFromPathname(pathname)

  useEffect(() => {
    document.documentElement.lang = locale === 'en' ? 'en' : 'zh-CN'
  }, [locale])

  const setLocale = useCallback(
    (next: Locale) => {
      if (next === locale) return
      writeLocaleCookie(next)
      const basePath = stripLocalePrefix(pathname)
      const target = localizePath(basePath, next)
      if (target !== pathname) {
        router.push(target)
      }
    },
    [locale, pathname, router]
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
