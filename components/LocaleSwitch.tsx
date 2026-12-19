'use client'

import { useLocale } from './LocaleProvider'

export default function LocaleSwitch() {
  const { t, toggleLocale } = useLocale()

  return (
    <button
      type="button"
      className="locale-switch"
      aria-label={t.switchLangAria}
      title={t.switchLangTitle}
      onClick={toggleLocale}
    >
      <span>{t.switchLangBadge}</span>
    </button>
  )
}
