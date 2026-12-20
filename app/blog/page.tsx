import { genPageMetadata } from 'app/seo'
import BlogListView from '@/lib/views/BlogListView'

export const metadata = genPageMetadata({
  title: 'Blog',
  alternates: {
    canonical: '/blog',
    languages: { 'zh-CN': '/blog', en: '/en/blog' },
  },
})

export default function BlogPage() {
  return <BlogListView locale="zh" pageNumber={1} />
}
