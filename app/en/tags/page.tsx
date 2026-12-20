import { genPageMetadata } from 'app/seo'
import TagsView from '@/lib/views/TagsView'

export const metadata = genPageMetadata({
  title: 'Tags',
  description: 'Things I blog about',
  alternates: {
    canonical: '/en/tags',
    languages: { 'zh-CN': '/tags', en: '/en/tags' },
  },
})

export default function Page() {
  return <TagsView locale="en" />
}
