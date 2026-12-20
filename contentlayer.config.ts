import { defineDocumentType, ComputedFields, makeSource } from 'contentlayer2/source-files'
import { writeFileSync } from 'fs'
import readingTime from 'reading-time'
import { slug } from 'github-slugger'
import path from 'path'
import { fromHtmlIsomorphic } from 'hast-util-from-html-isomorphic'
import { visit, SKIP } from 'unist-util-visit'
// Remark packages
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import { remarkAlert } from 'remark-github-blockquote-alert'
import {
  remarkExtractFrontmatter,
  remarkCodeTitles,
  remarkImgToJsx,
  extractTocHeadings,
} from 'pliny/mdx-plugins/index.js'
// Rehype packages
import rehypeSlug from 'rehype-slug'
import rehypeAutolinkHeadings from 'rehype-autolink-headings'
import rehypeKatex from 'rehype-katex'
import rehypeKatexNoTranslate from 'rehype-katex-notranslate'
import rehypeCitation from 'rehype-citation'
import rehypePrismPlus from 'rehype-prism-plus'
import rehypePresetMinify from 'rehype-preset-minify'
import siteMetadata from './data/siteMetadata'
import { allCoreContent, sortPosts } from 'pliny/utils/contentlayer.js'
import prettier from 'prettier'

const root = process.cwd()
const isProduction = process.env.NODE_ENV === 'production'

// heroicon mini link
const icon = fromHtmlIsomorphic(
  `
  <span class="content-header-link">
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5 linkicon">
  <path d="M12.232 4.232a2.5 2.5 0 0 1 3.536 3.536l-1.225 1.224a.75.75 0 0 0 1.061 1.06l1.224-1.224a4 4 0 0 0-5.656-5.656l-3 3a4 4 0 0 0 .225 5.865.75.75 0 0 0 .977-1.138 2.5 2.5 0 0 1-.142-3.667l3-3Z" />
  <path d="M11.603 7.963a.75.75 0 0 0-.977 1.138 2.5 2.5 0 0 1 .142 3.667l-3 3a2.5 2.5 0 0 1-3.536-3.536l1.225-1.224a.75.75 0 0 0-1.061-1.06l-1.224 1.224a4 4 0 1 0 5.656 5.656l3-3a4 4 0 0 0-.225-5.865Z" />
  </svg>
  </span>
`,
  { fragment: true }
)

const computedFields: ComputedFields = {
  readingTime: { type: 'json', resolve: (doc) => readingTime(doc.body.raw) },
  slug: {
    type: 'string',
    resolve: (doc) => doc._raw.flattenedPath.replace(/^.+?(\/)/, ''),
  },
  path: {
    type: 'string',
    resolve: (doc) => doc._raw.flattenedPath,
  },
  filePath: {
    type: 'string',
    resolve: (doc) => doc._raw.sourceFilePath,
  },
  toc: { type: 'json', resolve: (doc) => extractTocHeadings(doc.body.raw) },
}

/**
 * Count the occurrences of all tags across blog posts and write to json file
 */
async function createTagCount(allBlogs) {
  const tagCount: Record<string, number> = {}
  allBlogs.forEach((file) => {
    if (file.tags && (!isProduction || file.draft !== true)) {
      file.tags.forEach((tag) => {
        const formattedTag = slug(tag)
        if (formattedTag in tagCount) {
          tagCount[formattedTag] += 1
        } else {
          tagCount[formattedTag] = 1
        }
      })
    }
  })
  const formatted = await prettier.format(JSON.stringify(tagCount, null, 2), { parser: 'json' })
  writeFileSync('./app/tag-data.json', formatted)
}

type VectorSymbolSpec = {
  symbol: string
  elements: Array<{ tag: 'path' | 'circle' | 'rect'; props: Record<string, string | number> }>
}

const vectorSymbols: Record<string, VectorSymbolSpec> = {
  check: { symbol: 'check', elements: [{ tag: 'path', props: { d: 'm4 12 5 5L20 6' } }] },
  cross: { symbol: 'cross', elements: [{ tag: 'path', props: { d: 'm6 6 12 12M6 18 18 6' } }] },
  alert: {
    symbol: 'alert',
    elements: [
      {
        tag: 'path',
        props: { d: 'M10 4a2.3 2.3 0 0 1 4 0l8 14a2 2 0 0 1-2 3H4a2 2 0 0 1-2-3zM12 9v4m0 4v.1' },
      },
    ],
  },
  target: {
    symbol: 'target',
    elements: [
      { tag: 'circle', props: { cx: 12, cy: 12, r: 9.5 } },
      { tag: 'circle', props: { cx: 12, cy: 12, r: 5.5 } },
      { tag: 'circle', props: { cx: 12, cy: 12, r: 1.5, fill: 'currentColor' } },
    ],
  },
  bulb: {
    symbol: 'bulb',
    elements: [
      {
        tag: 'path',
        props: { d: 'M9 17c0-4-4-4-4-9a7 7 0 1 1 14 0c0 5-4 5-4 9ZM10 21h4' },
      },
    ],
  },
  flame: {
    symbol: 'flame',
    elements: [
      {
        tag: 'path',
        props: {
          d: 'M10 2c7 3 4 8 7 9l1-4c8 10-3 18-10 14C2 18 3 12 6 9l1 4c3-2 5-6 3-11Z',
        },
      },
    ],
  },
  snow: {
    symbol: 'snow',
    elements: [
      {
        tag: 'path',
        props: { d: 'M12 2v20M3 7l18 10M3 17 21 7M9 3l3 3 3-3M9 21l3-3 3 3' },
      },
    ],
  },
  search: {
    symbol: 'search',
    elements: [
      { tag: 'circle', props: { cx: 10.5, cy: 10.5, r: 7.5 } },
      { tag: 'path', props: { d: 'm16 16 5 5' } },
    ],
  },
  palette: {
    symbol: 'palette',
    elements: [
      {
        tag: 'path',
        props: { d: 'M12 2a10 10 0 0 0 0 20c5 0-1-5 4-6 10-1 6-14-4-14Z' },
      },
      {
        tag: 'path',
        props: { d: 'M7 9v.1m5-3v.1m5 3v.1m-11 5v.1', strokeWidth: 2.6 },
      },
    ],
  },
  book: {
    symbol: 'book',
    elements: [{ tag: 'path', props: { d: 'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5Q16 3 12 6v14' } }],
  },
  sync: {
    symbol: 'sync',
    elements: [
      {
        tag: 'path',
        props: { d: 'M3 10a9 9 0 0 1 16-4l2 3m0-6v6h-6m6 5a9 9 0 0 1-16 4l-2-3m0 6v-6h6' },
      },
    ],
  },
  terminal: {
    symbol: 'terminal',
    elements: [
      { tag: 'rect', props: { x: 2, y: 4, width: 20, height: 16, rx: 3 } },
      { tag: 'path', props: { d: 'm6.5 9 3 3-3 3m6 0h4' } },
    ],
  },
  key: {
    symbol: 'key',
    elements: [
      { tag: 'circle', props: { cx: 8, cy: 15, r: 5.5 } },
      { tag: 'path', props: { d: 'm12 11 8-8m-4 4 3 3m0-6 3 3' } },
    ],
  },
  arrowUp: {
    symbol: 'arrowUp',
    elements: [{ tag: 'path', props: { d: 'M12 21V3m-7 7 7-7 7 7' } }],
  },
  flash: {
    symbol: 'flash',
    elements: [{ tag: 'path', props: { d: 'M13 2 4 14h7l-1 8 10-13h-8z' } }],
  },
  chart: {
    symbol: 'chart',
    elements: [{ tag: 'path', props: { d: 'M3 3v18h18M7 16l5-6 3 2 6-8' } }],
  },
  lock: {
    symbol: 'lock',
    elements: [
      { tag: 'rect', props: { x: 4, y: 10, width: 16, height: 12, rx: 3 } },
      { tag: 'path', props: { d: 'M7 10V7a5 5 0 0 1 10 0v3' } },
    ],
  },
  right: {
    symbol: 'right',
    elements: [{ tag: 'path', props: { d: 'M3 12h17m-6-6 6 6-6 6' } }],
  },
  pen: {
    symbol: 'pen',
    elements: [
      {
        tag: 'path',
        props: {
          d: 'M16.1 4.4 18 2.5a1.7 1.7 0 0 1 2.4 0l1.1 1.1a1.7 1.7 0 0 1 0 2.4l-2 1.9M16 4.4 5 15.3 3.8 20 8.6 19 19.5 7.9 16 4.4ZM11.5 21H21',
        },
      },
    ],
  },
  user: {
    symbol: 'user',
    elements: [
      { tag: 'circle', props: { cx: 12, cy: 7, r: 4 } },
      { tag: 'path', props: { d: 'M4 21a8 7 0 0 1 16 0' } },
    ],
  },
  clock: {
    symbol: 'clock',
    elements: [
      { tag: 'circle', props: { cx: 12, cy: 12, r: 9 } },
      { tag: 'path', props: { d: 'M12 6.5V12l4 2.5' } },
    ],
  },
  red: {
    symbol: 'red',
    elements: [{ tag: 'circle', props: { cx: 12, cy: 12, r: 6.5, fill: 'currentColor' } }],
  },
  green: {
    symbol: 'green',
    elements: [{ tag: 'circle', props: { cx: 12, cy: 12, r: 6.5, fill: 'currentColor' } }],
  },
  blue: {
    symbol: 'blue',
    elements: [{ tag: 'circle', props: { cx: 12, cy: 12, r: 6.5, fill: 'currentColor' } }],
  },
}

const emojiToSymbolKey: Record<string, keyof typeof vectorSymbols> = {
  '✅': 'check',
  '❌': 'cross',
  '⚠️': 'alert',
  '⚠': 'alert',
  '🎯': 'target',
  '💡': 'bulb',
  '🔥': 'flame',
  '❄️': 'snow',
  '❄': 'snow',
  '🔍': 'search',
  '🎨': 'palette',
  '📚': 'book',
  '📖': 'book',
  '📑': 'book',
  '📄': 'book',
  '🔄': 'sync',
  '🤖': 'terminal',
  '💻': 'terminal',
  '🔑': 'key',
  '🚀': 'arrowUp',
  '⚡': 'flash',
  '📈': 'chart',
  '📊': 'chart',
  '🔒': 'lock',
  '👉': 'right',
  '📝': 'pen',
  '✍️': 'pen',
  '✍': 'pen',
  '👤': 'user',
  '⏱️': 'clock',
  '⏱': 'clock',
  '🔴': 'red',
  '🟢': 'green',
  '🔵': 'blue',
}

const statusSymbolRegex = new RegExp(
  `(${Object.keys(emojiToSymbolKey)
    .sort((a, b) => b.length - a.length)
    .join('|')})`,
  'g'
)
const skippedSymbolParents = new Set(['code', 'pre', 'script', 'style', 'svg'])

function rehypeStatusSymbols() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (tree: any) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    visit(tree, (node: any, index: number | undefined, parent: any) => {
      if (node.type === 'element' && skippedSymbolParents.has(node.tagName)) {
        return SKIP
      }
      if (node.type !== 'text' || !parent || typeof index !== 'number') return
      const value: string = node.value
      if (!statusSymbolRegex.test(value)) return
      statusSymbolRegex.lastIndex = 0

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const replacements: any[] = []
      let cursor = 0
      let match: RegExpExecArray | null
      while ((match = statusSymbolRegex.exec(value)) !== null) {
        if (match.index > cursor) {
          replacements.push({ type: 'text', value: value.slice(cursor, match.index) })
        }
        const key = emojiToSymbolKey[match[0]]
        const entry = key ? vectorSymbols[key] : undefined
        if (entry) {
          replacements.push({
            type: 'element',
            tagName: 'span',
            properties: {
              className: ['md-symbol'],
              'data-symbol': entry.symbol,
              ariaHidden: 'true',
            },
            children: [
              {
                type: 'element',
                tagName: 'svg',
                properties: {
                  className: ['glyph'],
                  width: 17,
                  height: 17,
                  viewBox: '0 0 24 24',
                  fill: 'none',
                  stroke: 'currentColor',
                  strokeWidth: 1.85,
                  strokeLinecap: 'round',
                  strokeLinejoin: 'round',
                },
                children: [
                  {
                    type: 'element',
                    tagName: 'use',
                    properties: { href: `#md-sym-${entry.symbol}` },
                    children: [],
                  },
                ],
              },
            ],
          })
        }
        cursor = match.index + match[0].length
      }
      if (cursor < value.length) {
        replacements.push({ type: 'text', value: value.slice(cursor) })
      }
      parent.children.splice(index, 1, ...replacements)
      return index + replacements.length
    })
  }
}

function createSearchIndex(
  allBlogs,
  allBlogEns: Array<{ slug: string; title?: string; summary?: string }> = []
) {
  if (
    siteMetadata?.search?.provider === 'kbar' &&
    siteMetadata.search.kbarConfig.searchDocumentsPath
  ) {
    const sorted = allCoreContent(sortPosts(allBlogs))
    const enBySlug = new Map(allBlogEns.map((post) => [post.slug, post]))
    const slimPosts = sorted.map((post) => ({
      path: post.path,
      title: post.title,
      date: post.date,
      summary: post.summary || '',
      tags: post.tags || [],
    }))
    const slimPostsEn = sorted.map((post) => {
      const translated = enBySlug.get(post.slug)
      return {
        path: post.path,
        title: translated?.title || post.title,
        date: post.date,
        summary: translated?.summary || post.summary || '',
        tags: post.tags || [],
      }
    })
    const baseName = path.basename(siteMetadata.search.kbarConfig.searchDocumentsPath)
    writeFileSync(`public/${baseName}`, JSON.stringify(slimPosts))
    writeFileSync(`public/${baseName.replace(/\.json$/, '.en.json')}`, JSON.stringify(slimPostsEn))
    console.log('Local search index (zh + en) generated...')
  }
}

const blogFields = {
  title: { type: 'string' as const, required: true },
  date: { type: 'date' as const, required: true },
  tags: { type: 'list' as const, of: { type: 'string' as const }, default: [] },
  lastmod: { type: 'date' as const },
  draft: { type: 'boolean' as const },
  comments: { type: 'boolean' as const, default: false },
  summary: { type: 'string' as const },
  images: { type: 'json' as const },
  authors: { type: 'list' as const, of: { type: 'string' as const } },
  layout: { type: 'string' as const },
  bibliography: { type: 'string' as const },
  canonicalUrl: { type: 'string' as const },
}

export const Blog = defineDocumentType(() => ({
  name: 'Blog',
  filePathPattern: 'blog/**/*.mdx',
  contentType: 'mdx',
  fields: blogFields,
  computedFields: {
    ...computedFields,
    structuredData: {
      type: 'json',
      resolve: (doc) => ({
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: doc.title,
        datePublished: doc.date,
        dateModified: doc.lastmod || doc.date,
        description: doc.summary,
        image: doc.images ? doc.images[0] : siteMetadata.socialBanner,
        url: `${siteMetadata.siteUrl}/${encodeURI(doc._raw.flattenedPath)}`,
        mainEntityOfPage: `${siteMetadata.siteUrl}/${encodeURI(doc._raw.flattenedPath)}`,
        inLanguage: siteMetadata.language,
        keywords: doc.tags,
        publisher: { '@type': 'Person', name: siteMetadata.author, url: siteMetadata.siteUrl },
      }),
    },
  },
}))

export const BlogEn = defineDocumentType(() => ({
  name: 'BlogEn',
  filePathPattern: 'blog-en/**/*.mdx',
  contentType: 'mdx',
  fields: {
    ...blogFields,
    sourceHash: { type: 'string' },
  },
  computedFields: {
    readingTime: { type: 'json', resolve: (doc) => readingTime(doc.body.raw) },
    slug: {
      type: 'string',
      resolve: (doc) => doc._raw.flattenedPath.replace(/^blog-en\//, ''),
    },
    path: {
      type: 'string',
      resolve: (doc) => `blog/${doc._raw.flattenedPath.replace(/^blog-en\//, '')}`,
    },
    filePath: {
      type: 'string',
      resolve: (doc) => doc._raw.sourceFilePath,
    },
    toc: { type: 'json', resolve: (doc) => extractTocHeadings(doc.body.raw) },
    structuredData: {
      type: 'json',
      resolve: (doc) => {
        const canonicalPath = `blog/${doc._raw.flattenedPath.replace(/^blog-en\//, '')}`
        return {
          '@context': 'https://schema.org',
          '@type': 'BlogPosting',
          headline: doc.title,
          datePublished: doc.date,
          dateModified: doc.lastmod || doc.date,
          description: doc.summary,
          image: doc.images ? doc.images[0] : siteMetadata.socialBanner,
          url: `${siteMetadata.siteUrl}/${encodeURI(canonicalPath)}`,
          mainEntityOfPage: `${siteMetadata.siteUrl}/${encodeURI(canonicalPath)}`,
          inLanguage: 'en',
          keywords: doc.tags,
          publisher: { '@type': 'Person', name: siteMetadata.author, url: siteMetadata.siteUrl },
        }
      },
    },
  },
}))

export const Authors = defineDocumentType(() => ({
  name: 'Authors',
  filePathPattern: 'authors/**/*.mdx',
  contentType: 'mdx',
  fields: {
    name: { type: 'string', required: true },
    avatar: { type: 'string' },
    occupation: { type: 'string' },
    company: { type: 'string' },
    email: { type: 'string' },
    twitter: { type: 'string' },
    bluesky: { type: 'string' },
    linkedin: { type: 'string' },
    github: { type: 'string' },
    layout: { type: 'string' },
  },
  computedFields,
}))

export default makeSource({
  contentDirPath: 'data',
  documentTypes: [Blog, BlogEn, Authors],
  mdx: {
    cwd: process.cwd(),
    remarkPlugins: [
      remarkExtractFrontmatter,
      remarkGfm,
      remarkCodeTitles,
      remarkMath,
      remarkImgToJsx,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      remarkAlert as any,
    ],
    rehypePlugins: [
      rehypeSlug,
      [
        rehypeAutolinkHeadings,
        {
          behavior: 'prepend',
          headingProperties: {
            className: ['content-header'],
          },
          content: icon,
        },
      ],
      [rehypeKatex, { output: 'html' }],
      rehypeKatexNoTranslate,
      [rehypeCitation, { path: path.join(root, 'data') }],
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      [rehypePrismPlus as any, { defaultLanguage: 'js', ignoreMissing: true }],
      rehypeStatusSymbols,
      rehypePresetMinify,
    ],
  },
  onSuccess: async (importData) => {
    const { allBlogs, allBlogEns } = await importData()
    createTagCount(allBlogs)
    createSearchIndex(allBlogs, allBlogEns)
  },
})
