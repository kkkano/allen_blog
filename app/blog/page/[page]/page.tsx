import { genPageMetadata } from 'app/seo'
import BlogListView, { getBlogPageStaticParams } from '@/lib/views/BlogListView'

export const dynamicParams = false

export function generateStaticParams() {
  return getBlogPageStaticParams()
}

export async function generateMetadata(props: { params: Promise<{ page: string }> }) {
  const { page } = await props.params
  return genPageMetadata({
    title: `Blog · 第 ${page} 页`,
    alternates: {
      canonical: `/blog/page/${page}`,
      languages: { 'zh-CN': `/blog/page/${page}`, en: `/en/blog/page/${page}` },
    },
  })
}

export default async function Page(props: { params: Promise<{ page: string }> }) {
  const { page } = await props.params
  return <BlogListView locale="zh" pageNumber={parseInt(page, 10)} />
}
