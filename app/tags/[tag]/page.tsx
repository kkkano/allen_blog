import { slug } from 'github-slugger'
import siteMetadata from '@/data/siteMetadata'
import ListLayout from '@/layouts/ListLayoutWithTags'
import { toPostEntry } from '@/components/PostList'
import { genPageMetadata } from 'app/seo'
import { Metadata } from 'next'
import { getLocale } from '@/lib/locale.server'
import { getSortedLocalizedCorePosts } from '@/lib/posts'

export const dynamic = 'force-dynamic'

const POSTS_PER_PAGE = 5

export async function generateMetadata(props: {
  params: Promise<{ tag: string }>
}): Promise<Metadata> {
  const params = await props.params
  const locale = await getLocale()
  const tag = decodeURI(params.tag)
  return genPageMetadata({
    title: tag,
    description:
      locale === 'en'
        ? `Posts tagged with ${tag} on ${siteMetadata.title}`
        : `${siteMetadata.title} 中标签为 ${tag} 的文章`,
    alternates: {
      canonical: './',
      types: {
        'application/rss+xml': `${siteMetadata.siteUrl}/tags/${tag}/feed.xml`,
      },
    },
  })
}

export default async function TagPage(props: { params: Promise<{ tag: string }> }) {
  const params = await props.params
  const locale = await getLocale()
  const tag = decodeURI(params.tag)
  const filteredPosts = getSortedLocalizedCorePosts(locale).filter(
    (post) => post.tags && post.tags.map((t) => slug(t)).includes(tag)
  )
  const totalPages = Math.ceil(filteredPosts.length / POSTS_PER_PAGE)
  const initialDisplayPosts = filteredPosts.slice(0, POSTS_PER_PAGE).map(toPostEntry)
  const pagination = {
    currentPage: 1,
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
