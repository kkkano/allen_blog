import TagCloud from '@/components/TagCloud'
import { rankedTags } from 'lib/tags'
import { genPageMetadata } from 'app/seo'
import { getLocale } from '@/lib/locale.server'
import { getMessages } from '@/lib/i18n'

export const metadata = genPageMetadata({ title: 'Tags', description: 'Things I blog about' })

export default async function Page() {
  const locale = await getLocale()
  const t = getMessages(locale)

  return (
    <section className="column inner">
      <div className="page-head">
        <h1>{t.tagsTitle}</h1>
        <span>{t.tagCount(rankedTags.length)}</span>
      </div>
      <TagCloud tags={rankedTags} locale={locale} />
    </section>
  )
}
