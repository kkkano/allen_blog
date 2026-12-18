import TagCloud from '@/components/TagCloud'
import { rankedTags } from 'lib/tags'
import { genPageMetadata } from 'app/seo'

export const metadata = genPageMetadata({ title: 'Tags', description: 'Things I blog about' })

export default function Page() {
  return (
    <section className="column inner">
      <div className="page-head">
        <h1>标签</h1>
        <span>{rankedTags.length} 个标签</span>
      </div>
      <TagCloud tags={rankedTags} />
    </section>
  )
}
