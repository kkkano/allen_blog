import { slug } from 'github-slugger'
import ListLayout from '@/layouts/ListLayoutWithTags'
import { toPostEntry } from '@/components/PostList'
import { notFound } from 'next/navigation'
import { getLocale } from '@/lib/locale.server'
import { getSortedLocalizedCorePosts } from '@/lib/posts'

export const dynamic = 'force-dynamic'

const POSTS_PER_PAGE = 5

export default async function TagPage(props: { params: Promise<{ tag: string; page: string }> }) {
  const params = await props.params
  const locale = await getLocale()
  const tag = decodeURI(params.tag)
  const pageNumber = parseInt(params.page)
  const filteredPosts = getSortedLocalizedCorePosts(locale).filter(
    (post) => post.tags && post.tags.map((t) => slug(t)).includes(tag)
  )
  const totalPages = Math.ceil(filteredPosts.length / POSTS_PER_PAGE)

  // Return 404 for invalid page numbers or empty pages
  if (pageNumber <= 0 || pageNumber > totalPages || isNaN(pageNumber)) {
    return notFound()
  }
  const initialDisplayPosts = filteredPosts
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
      tag={tag}
      locale={locale}
    />
  )
}
