import type { Metadata } from 'next'
import BlogPostView, {
  buildBlogPostMetadata,
  getBlogPostStaticParams,
} from '@/lib/views/BlogPostView'

export const dynamicParams = false

export function generateStaticParams() {
  return getBlogPostStaticParams()
}

export async function generateMetadata(props: {
  params: Promise<{ slug: string[] }>
}): Promise<Metadata | undefined> {
  const { slug } = await props.params
  return buildBlogPostMetadata(slug, 'en')
}

export default async function Page(props: { params: Promise<{ slug: string[] }> }) {
  const { slug } = await props.params
  return <BlogPostView slugParts={slug} locale="en" />
}
