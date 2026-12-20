import { MetadataRoute } from 'next'
import { allBlogs } from 'contentlayer/generated'
import siteMetadata from '@/data/siteMetadata'

export const dynamic = 'force-static'

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = siteMetadata.siteUrl

  const activePosts = allBlogs.filter((post) => !post.draft)
  const blogRoutes = activePosts.flatMap((post) => {
    const encodedPath = encodeURI(post.path)
    const lastModified = post.lastmod || post.date
    const alternates = {
      languages: {
        'zh-CN': `${siteUrl}/${encodedPath}`,
        en: `${siteUrl}/en/${encodedPath}`,
      },
    }
    return [
      { url: `${siteUrl}/${encodedPath}`, lastModified, alternates },
      { url: `${siteUrl}/en/${encodedPath}`, lastModified, alternates },
    ]
  })

  // List pages change when a post is published, not on every build
  const latestPost = activePosts
    .map((post) => post.lastmod || post.date)
    .sort()
    .at(-1)

  const staticPaths = ['', 'blog', 'projects', 'tags', 'about']
  const routes = staticPaths.flatMap((route) => {
    const zhUrl = route ? `${siteUrl}/${route}` : siteUrl
    const enUrl = route ? `${siteUrl}/en/${route}` : `${siteUrl}/en`
    const alternates = {
      languages: {
        'zh-CN': zhUrl,
        en: enUrl,
      },
    }
    return [
      { url: zhUrl, lastModified: latestPost, alternates },
      { url: enUrl, lastModified: latestPost, alternates },
    ]
  })

  return [...routes, ...blogRoutes]
}
