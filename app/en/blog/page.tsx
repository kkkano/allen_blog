import { genPageMetadata } from 'app/seo'
import BlogListView from '@/lib/views/BlogListView'

export const metadata = genPageMetadata({
  title: 'Blog',
  alternates: {
    canonical: '/en/blog',
    languages: { 'zh-CN': '/blog', en: '/en/blog' },
  },
})

export default function BlogPage() {
  return <BlogListView locale="en" pageNumber={1} />
}
