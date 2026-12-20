'use client'

import Link from '@/components/Link'
import Icon from '@/components/Icon'
import { useLocale } from '@/components/LocaleProvider'
import { localizePath } from '@/lib/i18n'

export default function NotFound() {
  const { locale, t } = useLocale()

  return (
    <section className="column inner">
      <div className="page-head">
        <h1>{t.notFoundTitle}</h1>
      </div>
      <Link href={localizePath('/', locale)} className="back">
        <Icon name="left" />
        {t.backHome}
      </Link>
    </section>
  )
}
