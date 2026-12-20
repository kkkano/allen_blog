import 'css/prism.css'
import 'katex/dist/katex.css'
import 'remark-github-blockquote-alert/alert.css'

import { components } from '@/components/MDXComponents'
import { MDXLayoutRenderer } from 'pliny/mdx-components'
import { coreContent } from 'pliny/utils/contentlayer'
import { allBlogs } from 'contentlayer/generated'
import PostSimple from '@/layouts/PostSimple'
import PostLayout from '@/layouts/PostLayout'
import PostBanner from '@/layouts/PostBanner'
import type { Metadata } from 'next'
import siteMetadata from '@/data/siteMetadata'
import { notFound } from 'next/navigation'
import {
  getAuthorDetails,
  getLocalizedPost,
  getSortedLocalizedCorePosts,
} from '@/lib/posts'
import { localizePath, type Locale } from '@/lib/i18n'

const defaultLayout = 'PostLayout'
const layouts = {
  PostSimple,
  PostLayout,
  PostBanner,
}

export function getBlogPostStaticParams() {
  return allBlogs.map((p) => ({
    slug: p.slug.split('/').map((name) => decodeURI(name)),
  }))
}

export function buildBlogPostMetadata(slugParts: string[], locale: Locale): Metadata | undefined {
  const slug = decodeURI(slugParts.join('/'))
  const localized = getLocalizedPost(slug, locale)
  if (!localized) return

  const { post } = localized
  const authorDetails = getAuthorDetails(post.authors || ['allen'])
  const publishedAt = new Date(post.date).toISOString()
  const modifiedAt = new Date(post.lastmod || post.date).toISOString()
  const authors = authorDetails.map((author) => author.name)

  let imageList = [siteMetadata.socialBanner]
  if (post.images) {
    imageList = typeof post.images === 'string' ? [post.images] : post.images
  }
  const ogImages = imageList.map((img) => ({
    url: img.includes('http') ? img : siteMetadata.siteUrl + img,
  }))

  const encodedPath = `/${encodeURI(post.path)}`
  const canonicalPath = localizePath(encodedPath, locale)

  return {
    title: post.title,
    description: post.summary,
    keywords: post.tags,
    alternates: {
      canonical: canonicalPath,
      languages: {
        'zh-CN': encodedPath,
        en: localizePath(encodedPath, 'en'),
      },
    },
    openGraph: {
      title: post.title,
      description: post.summary,
      siteName: siteMetadata.title,
      locale: locale === 'en' ? 'en_US' : 'zh_CN',
      type: 'article',
      publishedTime: publishedAt,
      modifiedTime: modifiedAt,
      url: canonicalPath,
      images: ogImages,
      authors: authors.length > 0 ? authors : [siteMetadata.author],
    },
    twitter: {
      card: 'summary_large_image',
      title: post.title,
      description: post.summary,
      images: imageList,
    },
  }
}

export default function BlogPostView({
  slugParts,
  locale,
}: {
  slugParts: string[]
  locale: Locale
}) {
  const slug = decodeURI(slugParts.join('/'))
  const sortedCoreContents = getSortedLocalizedCorePosts(locale)
  const postIndex = sortedCoreContents.findIndex((p) => p.slug === slug)
  if (postIndex === -1) {
    return notFound()
  }

  const prev = sortedCoreContents[postIndex + 1]
  const next = sortedCoreContents[postIndex - 1]
  const localized = getLocalizedPost(slug, locale)
  if (!localized) {
    return notFound()
  }

  const { post, untranslated } = localized
  const authorDetails = getAuthorDetails(post.authors || ['allen'])
  const mainContent = coreContent(post)
  const jsonLd = {
    ...post.structuredData,
    url: `${siteMetadata.siteUrl}${localizePath(`/${encodeURI(post.path)}`, locale)}`,
    mainEntityOfPage: `${siteMetadata.siteUrl}${localizePath(`/${encodeURI(post.path)}`, locale)}`,
    inLanguage: locale === 'en' ? 'en' : siteMetadata.language,
    author: authorDetails.map((author) => ({
      '@type': 'Person',
      name: author.name,
      url: `${siteMetadata.siteUrl}${localizePath('/about', locale)}`,
    })),
  }

  const Layout = layouts[post.layout || defaultLayout]

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Layout
        content={mainContent}
        authorDetails={authorDetails}
        next={next}
        prev={prev}
        locale={locale}
        untranslated={untranslated}
      >
        <MDXLayoutRenderer code={post.body.code} components={components} toc={post.toc} />
      </Layout>
    </>
  )
}
