import Main from 'app/Main'
import { toPostEntry } from '@/components/PostList'
import siteMetadata from '@/data/siteMetadata'
import { getLocalizedAuthor, getSortedLocalizedCorePosts } from '@/lib/posts'
import type { Locale } from '@/lib/i18n'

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

function buildHomeJsonLd(locale: Locale) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${siteMetadata.siteUrl}/#website`,
        url: locale === 'en' ? `${siteMetadata.siteUrl}/en` : siteMetadata.siteUrl,
        name: siteMetadata.title,
        description: siteMetadata.seoDescription,
        inLanguage: locale === 'en' ? 'en' : siteMetadata.language,
        author: { '@id': `${siteMetadata.siteUrl}/#author` },
      },
      {
        '@type': 'Person',
        '@id': `${siteMetadata.siteUrl}/#author`,
        name: siteMetadata.author,
        url: `${siteMetadata.siteUrl}${locale === 'en' ? '/en/about' : '/about'}`,
        sameAs: [siteMetadata.github, siteMetadata.linkedin].filter(Boolean),
      },
    ],
  }
}

export default function HomeView({ locale }: { locale: Locale }) {
  const author = getLocalizedAuthor(locale)
  const avatar = author?.avatar || '/static/images/allen_avatar.webp'
  const posts = getSortedLocalizedCorePosts(locale).slice(0, MAX_HOME_POSTS).map(toPostEntry)
  const jsonLd = buildHomeJsonLd(locale)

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
