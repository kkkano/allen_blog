import type { CoreContent } from 'pliny/utils/contentlayer'
import type { Blog } from 'contentlayer/generated'
import Icon from './Icon'
import Link from './Link'
import Tag from './Tag'

export type Entry = Pick<CoreContent<Blog>, 'path' | 'date' | 'title' | 'summary' | 'tags'> & {
  readingTime: { minutes: number }
}

export function toPostEntry(post: CoreContent<Blog>): Entry {
  return {
    path: post.path,
    date: post.date,
    title: post.title,
    summary: post.summary,
    tags: post.tags,
    readingTime: { minutes: post.readingTime.minutes },
  }
}

export function PostMeta({ post }: { post: Pick<Entry, 'date' | 'readingTime'> }) {
  const date = post.date.slice(0, 10)
  return (
    <div className="meta">
      <time dateTime={date}>
        <Icon name="calendar" size={14} />
        {date.replaceAll('-', '.')}
      </time>
      <span>
        <Icon name="clock" size={14} />
        {Math.ceil(post.readingTime.minutes)} 分钟
      </span>
    </div>
  )
}

export function PostTags({ tags, max }: { tags: string[]; max?: number }) {
  const visible = typeof max === 'number' && tags.length > max ? tags.slice(0, max) : tags
  const hiddenCount = tags.length - visible.length
  return (
    <div className="tags">
      {visible.map((tag) => (
        <Tag text={tag} key={tag} />
      ))}
      {hiddenCount > 0 && (
        <span className="tag-more" aria-label={`其余 ${hiddenCount} 个标签`}>
          +{hiddenCount}
        </span>
      )}
    </div>
  )
}

export default function PostList({ posts }: { posts: Entry[] }) {
  if (!posts.length) return <p>暂无文章</p>
  return (
    <div className="posts">
      {posts.map((post) => (
        <article className="entry" key={post.path}>
          <div className="entry-body">
            <PostMeta post={post} />
            <h3>
              <Link className="post-link" href={`/${post.path}`} prefetch={false}>
                {post.title}
              </Link>
            </h3>
            {post.summary && <p className="summary">{post.summary}</p>}
            <PostTags tags={post.tags} max={5} />
          </div>
        </article>
      ))}
    </div>
  )
}
