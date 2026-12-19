import { allAuthors } from 'contentlayer/generated'
import Main from './Main'
import { toPostEntry } from '@/components/PostList'
import siteMetadata from '@/data/siteMetadata'
import { getLocale } from '@/lib/locale.server'
import { getSortedLocalizedCorePosts } from '@/lib/posts'

const MAX_HOME_POSTS = 5
const HERO_TOPICS = [
  'Machine Learning',
  'Deep Learning',
  'Transformers',
  'LLM Engineering',
  'AI Agents',
  'Neural Networks',
  'Python',
  'Systems',
]

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      '@id': `${siteMetadata.siteUrl}/#website`,
      url: siteMetadata.siteUrl,
      name: siteMetadata.title,
      description: siteMetadata.seoDescription,
      inLanguage: siteMetadata.language,
      author: { '@id': `${siteMetadata.siteUrl}/#author` },
    },
    {
      '@type': 'Person',
      '@id': `${siteMetadata.siteUrl}/#author`,
      name: siteMetadata.author,
      url: `${siteMetadata.siteUrl}/about`,
      sameAs: [siteMetadata.github, siteMetadata.linkedin].filter(Boolean),
    },
  ],
}

export default async function Page() {
  const locale = await getLocale()
  const avatar =
    allAuthors.find((author) => author.slug === 'allen')?.avatar ||
    '/static/images/allen_avatar.png'
  const posts = getSortedLocalizedCorePosts(locale).slice(0, MAX_HOME_POSTS).map(toPostEntry)

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Main avatar={avatar} posts={posts} topTags={HERO_TOPICS} locale={locale} />
    </>
  )
}
