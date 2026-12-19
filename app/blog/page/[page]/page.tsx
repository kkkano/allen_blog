import ListLayout from '@/layouts/ListLayoutWithTags'
import { toPostEntry } from '@/components/PostList'
import { notFound } from 'next/navigation'
import { genPageMetadata } from 'app/seo'
import { getLocale } from '@/lib/locale.server'
import { getSortedLocalizedCorePosts } from '@/lib/posts'

export const dynamic = 'force-dynamic'

const POSTS_PER_PAGE = 5

export async function generateMetadata(props: { params: Promise<{ page: string }> }) {
  const params = await props.params
  const locale = await getLocale()
  return genPageMetadata({
    title: locale === 'en' ? `Blog · Page ${params.page}` : `Blog · 第 ${params.page} 页`,
  })
}

export default async function Page(props: { params: Promise<{ page: string }> }) {
  const params = await props.params
  const locale = await getLocale()
  const posts = getSortedLocalizedCorePosts(locale)
  const pageNumber = parseInt(params.page as string)
  const totalPages = Math.ceil(posts.length / POSTS_PER_PAGE)

  // Return 404 for invalid page numbers or empty pages
  if (pageNumber <= 0 || pageNumber > totalPages || isNaN(pageNumber)) {
    return notFound()
  }
  const initialDisplayPosts = posts
    .slice(POSTS_PER_PAGE * (pageNumber - 1), POSTS_PER_PAGE * pageNumber)
    .map(toPostEntry)
  const pagination = {
    currentPage: pageNumber,
    totalPages: totalPages,
  }

  return (
    <ListLayout
      posts={initialDisplayPosts}
      initialDisplayPosts={initialDisplayPosts}
      pagination={pagination}
      locale={locale}
    />
  )
}
