import {
  allAuthors,
  allBlogs,
  allBlogEns,
  type Authors,
  type Blog,
  type BlogEn,
} from 'contentlayer/generated'
import { allCoreContent, coreContent, sortPosts, type CoreContent } from 'pliny/utils/contentlayer'
import type { Locale } from '@/lib/i18n'

export type AnyBlog = Blog | BlogEn

const zhBySlug = new Map<string, Blog>(allBlogs.map((post) => [post.slug, post]))
const enBySlug = new Map<string, BlogEn>(allBlogEns.map((post) => [post.slug, post]))
const authorBySlug = new Map<string, Authors>(
  allAuthors.map((author) => [author.slug.toLowerCase(), author])
)

const zhSortedCorePosts: CoreContent<AnyBlog>[] = allCoreContent(sortPosts(allBlogs))
const enSortedCorePosts: CoreContent<AnyBlog>[] = zhSortedCorePosts.map((post) => {
  const translated = enBySlug.get(post.slug)
  if (!translated) return post
  return {
    ...post,
    title: translated.title,
    summary: translated.summary ?? post.summary,
    readingTime: translated.readingTime,
  }
})

export function getSortedLocalizedCorePosts(locale: Locale): CoreContent<AnyBlog>[] {
  return locale === 'en' ? enSortedCorePosts : zhSortedCorePosts
}

export function getLocalizedPost(
  slug: string,
  locale: Locale
): { post: AnyBlog; untranslated: boolean } | null {
  const zhPost = zhBySlug.get(slug)
  if (!zhPost) return null
  if (locale === 'zh') return { post: zhPost, untranslated: false }

  const enPost = enBySlug.get(slug)
  if (enPost) return { post: enPost, untranslated: false }
  return { post: zhPost, untranslated: true }
}

export function getAuthorDetails(authorSlugs: string[] = ['allen']): CoreContent<Authors>[] {
  return authorSlugs
    .map((slug) => authorBySlug.get(slug.toLowerCase()) || authorBySlug.get('allen'))
    .filter((author): author is Authors => Boolean(author))
    .map((author) => coreContent(author))
}

export function getLocalizedAuthor(locale: Locale): Authors {
  if (locale === 'en') {
    return (authorBySlug.get('allen.en') || authorBySlug.get('allen') || allAuthors[0]) as Authors
  }
  return (authorBySlug.get('allen') || allAuthors[0]) as Authors
}

export function getEnglishAuthor(): Authors {
  return (authorBySlug.get('allen.en') || authorBySlug.get('allen') || allAuthors[0]) as Authors
}
