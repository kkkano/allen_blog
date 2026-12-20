'use client'

import { useLocale } from './LocaleProvider'

export default function SkipLink() {
  const { t } = useLocale()
  return (
    <a className="skip" href="#content">
      {t.skipToContent}
    </a>
  )
}
