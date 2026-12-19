import { allBlogs, allBlogEns, type Blog, type BlogEn } from 'contentlayer/generated'
import { allCoreContent, sortPosts, type CoreContent } from 'pliny/utils/contentlayer'
import type { Locale } from '@/lib/i18n'

export type AnyBlog = Blog | BlogEn

const enBySlug = new Map<string, BlogEn>(allBlogEns.map((post) => [post.slug, post]))

export function getSortedLocalizedCorePosts(locale: Locale): CoreContent<AnyBlog>[] {
  const basePosts = allCoreContent(sortPosts(allBlogs))
  if (locale === 'zh') return basePosts

  return basePosts.map((post) => {
    const translated = enBySlug.get(post.slug)
    if (!translated) return post
    return {
      ...post,
      title: translated.title,
      summary: translated.summary ?? post.summary,
      readingTime: translated.readingTime,
    }
  })
}

export function getLocalizedPost(
  slug: string,
  locale: Locale
): { post: AnyBlog; untranslated: boolean } | null {
  const zhPost = allBlogs.find((p) => p.slug === slug)
  if (!zhPost) return null
  if (locale === 'zh') return { post: zhPost, untranslated: false }

  const enPost = enBySlug.get(slug)
  if (enPost) return { post: enPost, untranslated: false }
  return { post: zhPost, untranslated: true }
}
