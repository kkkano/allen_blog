import { sortPosts, allCoreContent } from 'pliny/utils/contentlayer'
import { allBlogs, allAuthors } from 'contentlayer/generated'
import Main from './Main'
import { toPostEntry } from '@/components/PostList'
import { rankedTags } from 'lib/tags'
import siteMetadata from '@/data/siteMetadata'

const MAX_HOME_POSTS = 5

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
  const avatar =
    allAuthors.find((author) => author.slug === 'allen')?.avatar ||
    '/static/images/allen_avatar.png'
  const sortedPosts = sortPosts(allBlogs)
  const posts = allCoreContent(sortedPosts).slice(0, MAX_HOME_POSTS).map(toPostEntry)

  const topTags = rankedTags.slice(0, 8).map((tag) => tag.label)

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Main avatar={avatar} posts={posts} topTags={topTags} />
    </>
  )
}
