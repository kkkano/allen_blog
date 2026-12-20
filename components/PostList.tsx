import type { CoreContent } from 'pliny/utils/contentlayer'
import type { AnyBlog } from '@/lib/posts'
import { getMessages, localizePath, type Locale } from '@/lib/i18n'
import Icon from './Icon'
import PrefetchLink from './PrefetchLink'
import Tag from './Tag'

export type Entry = Pick<CoreContent<AnyBlog>, 'path' | 'date' | 'title' | 'summary' | 'tags'> & {
  readingTime: { minutes: number }
}

export function toPostEntry(post: CoreContent<AnyBlog>): Entry {
  return {
    path: post.path,
    date: post.date,
    title: post.title,
    summary: post.summary,
    tags: post.tags,
    readingTime: { minutes: post.readingTime.minutes },
  }
}

export function PostMeta({
  post,
  locale = 'zh',
}: {
  post: Pick<Entry, 'date' | 'readingTime'>
  locale?: Locale
}) {
  const t = getMessages(locale)
  const date = post.date.slice(0, 10)
  return (
    <div className="meta">
      <time dateTime={date}>
        <Icon name="calendar" size={14} />
        {date.replaceAll('-', '.')}
      </time>
      <span>
        <Icon name="clock" size={14} />
        {t.minuteRead(Math.ceil(post.readingTime.minutes))}
      </span>
    </div>
  )
}

export function PostTags({
  tags,
  max,
  locale = 'zh',
}: {
  tags: string[]
  max?: number
  locale?: Locale
}) {
  const t = getMessages(locale)
  const visible = typeof max === 'number' && tags.length > max ? tags.slice(0, max) : tags
  const hiddenCount = tags.length - visible.length
  return (
    <div className="tags">
      {visible.map((tag) => (
        <Tag text={tag} key={tag} locale={locale} />
      ))}
      {hiddenCount > 0 && (
        <span className="tag-more" aria-label={t.moreTagsAria(hiddenCount)}>
          +{hiddenCount}
        </span>
      )}
    </div>
  )
}

export default function PostList({ posts, locale = 'zh' }: { posts: Entry[]; locale?: Locale }) {
  const t = getMessages(locale)
  if (!posts.length) return <p>{t.noPosts}</p>
  return (
    <div className="posts">
      {posts.map((post) => (
        <article className="entry" key={post.path}>
          <div className="entry-body">
            <PostMeta post={post} locale={locale} />
            <h3>
              <PrefetchLink className="post-link" href={localizePath(`/${post.path}`, locale)}>
                {post.title}
              </PrefetchLink>
            </h3>
            {post.summary && <p className="summary">{post.summary}</p>}
            <PostTags tags={post.tags} max={5} locale={locale} />
          </div>
        </article>
      ))}
    </div>
  )
}
