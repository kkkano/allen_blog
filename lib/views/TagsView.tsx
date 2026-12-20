import TagCloud from '@/components/TagCloud'
import { rankedTags } from '@/lib/tags'
import { getMessages, type Locale } from '@/lib/i18n'

export default function TagsView({ locale }: { locale: Locale }) {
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
