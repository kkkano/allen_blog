import ListLayout from '@/layouts/ListLayoutWithTags'
import { toPostEntry } from '@/components/PostList'
import { getSortedLocalizedCorePosts } from '@/lib/posts'
import { notFound } from 'next/navigation'
import type { Locale } from '@/lib/i18n'

export const POSTS_PER_PAGE = 5

export function getBlogPageStaticParams() {
  const totalPages = Math.ceil(getSortedLocalizedCorePosts('zh').length / POSTS_PER_PAGE)
  return Array.from({ length: totalPages }, (_, i) => ({ page: (i + 1).toString() }))
}

export default function BlogListView({
  locale,
  pageNumber = 1,
}: {
  locale: Locale
  pageNumber?: number
}) {
  const posts = getSortedLocalizedCorePosts(locale)
  const totalPages = Math.ceil(posts.length / POSTS_PER_PAGE)

  if (pageNumber <= 0 || pageNumber > totalPages || Number.isNaN(pageNumber)) {
    return notFound()
  }

  const initialDisplayPosts = posts
    .slice(POSTS_PER_PAGE * (pageNumber - 1), POSTS_PER_PAGE * pageNumber)
    .map(toPostEntry)

  return (
    <ListLayout
      posts={initialDisplayPosts}
      initialDisplayPosts={initialDisplayPosts}
      pagination={{ currentPage: pageNumber, totalPages }}
      locale={locale}
    />
  )
}
