import Link from '@/components/Link'
import Icon from '@/components/Icon'
import { getLocale } from '@/lib/locale.server'
import { getMessages } from '@/lib/i18n'

export default async function NotFound() {
  const locale = await getLocale()
  const t = getMessages(locale)

  return (
    <section className="column inner">
      <div className="page-head">
        <h1>{t.notFoundTitle}</h1>
      </div>
      <Link href="/" className="back">
        <Icon name="left" />
        {t.backHome}
      </Link>
    </section>
  )
}
