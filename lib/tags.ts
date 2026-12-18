import { slug } from 'github-slugger'
import { allBlogs } from 'contentlayer/generated'
import { allCoreContent, sortPosts } from 'pliny/utils/contentlayer'

// Keep the spelling from MDX while using the same URL keys as the tag routes.
const posts = allCoreContent(sortPosts([...allBlogs]))
const tags = new Map<string, { key: string; label: string; count: number }>()
for (const post of posts) {
  for (const label of post.tags) {
    const key = slug(label)
    const existing = tags.get(key)
    if (existing) existing.count++
    else tags.set(key, { key, label, count: 1 })
  }
}
export const postCount = posts.length
export const rankedTags = Array.from(tags.values()).sort((a, b) => b.count - a.count)
