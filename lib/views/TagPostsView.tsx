import { slug } from 'github-slugger'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import siteMetadata from '@/data/siteMetadata'
import ListLayout from '@/layouts/ListLayoutWithTags'
import { toPostEntry } from '@/components/PostList'
import { genPageMetadata } from 'app/seo'
import { getSortedLocalizedCorePosts } from '@/lib/posts'
import { rankedTags } from '@/lib/tags'
import { localizePath, type Locale } from '@/lib/i18n'

const POSTS_PER_PAGE = 5

export function getTagStaticParams() {
  return rankedTags.map(({ key }) => ({ tag: key }))
}

export function getTagPageStaticParams() {
  const params: Array<{ tag: string; page: string }> = []
  for (const { key, count } of rankedTags) {
    const totalPages = Math.max(1, Math.ceil(count / POSTS_PER_PAGE))
    for (let p = 1; p <= totalPages; p++) {
      params.push({ tag: key, page: String(p) })
    }
  }
  return params
}

export function buildTagMetadata(rawTag: string, locale: Locale): Metadata {
  const tag = decodeURI(rawTag)
  const zhPath = `/tags/${encodeURI(tag)}`
  return genPageMetadata({
    title: tag,
    description:
      locale === 'en'
        ? `Posts tagged with ${tag} on ${siteMetadata.title}`
        : `${siteMetadata.title} 中标签为 ${tag} 的文章`,
    alternates: {
      canonical: localizePath(zhPath, locale),
      languages: {
        'zh-CN': zhPath,
        en: localizePath(zhPath, 'en'),
      },
      types: {
        'application/rss+xml': `${siteMetadata.siteUrl}/tags/${tag}/feed.xml`,
      },
    },
  })
}

export default function TagPostsView({
  rawTag,
  locale,
  pageNumber = 1,
}: {
  rawTag: string
  locale: Locale
  pageNumber?: number
}) {
  const tag = decodeURI(rawTag)
  const filteredPosts = getSortedLocalizedCorePosts(locale).filter(
    (post) => post.tags && post.tags.map((t) => slug(t)).includes(tag)
  )
  const totalPages = Math.ceil(filteredPosts.length / POSTS_PER_PAGE)

  if (pageNumber <= 0 || pageNumber > totalPages || Number.isNaN(pageNumber)) {
    return notFound()
  }

  const initialDisplayPosts = filteredPosts
    .slice(POSTS_PER_PAGE * (pageNumber - 1), POSTS_PER_PAGE * pageNumber)
    .map(toPostEntry)

  return (
    <ListLayout
      posts={initialDisplayPosts}
      initialDisplayPosts={initialDisplayPosts}
      pagination={{ currentPage: pageNumber, totalPages }}
      tag={tag}
      locale={locale}
    />
  )
}
