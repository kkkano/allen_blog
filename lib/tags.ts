import { slug } from 'github-slugger'
import { allBlogs } from 'contentlayer/generated'
import { allCoreContent, sortPosts } from 'pliny/utils/contentlayer'
import { formatTagLabel } from './formatTagLabel'

// Keep URL keys aligned with tag routes while normalizing display capitalization.
const posts = allCoreContent(sortPosts([...allBlogs]))
const tags = new Map<string, { key: string; label: string; count: number }>()
for (const post of posts) {
  for (const rawLabel of post.tags) {
    const key = slug(rawLabel)
    const existing = tags.get(key)
    if (existing) existing.count++
    else tags.set(key, { key, label: formatTagLabel(rawLabel), count: 1 })
  }
}
export const postCount = posts.length
export const rankedTags = Array.from(tags.values()).sort((a, b) => b.count - a.count)
