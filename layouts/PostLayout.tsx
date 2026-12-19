import { ReactNode } from 'react'
import { CoreContent } from 'pliny/utils/contentlayer'
import type { Blog, Authors } from 'contentlayer/generated'
import Comments from '@/components/Comments'
import Link from '@/components/Link'
import Icon, { Scrawl } from '@/components/Icon'
import { PostMeta, PostTags } from '@/components/PostList'
import ReadingProgress from '@/components/ReadingProgress'
import Image from '@/components/Image'
import TOCSidebar from '@/components/TOCSidebar'
import siteMetadata from '@/data/siteMetadata'
import ScrollTopAndComment from '@/components/ScrollTopAndComment'

const editUrl = (path: string) => `${siteMetadata.siteRepo}/blob/main/data/${path}`

interface LayoutProps {
  content: CoreContent<Blog>
  authorDetails: CoreContent<Authors>[]
  next?: { path: string; title: string }
  prev?: { path: string; title: string }
  children: ReactNode
}

export default function PostLayout({ content, authorDetails, next, prev, children }: LayoutProps) {
  const { filePath, path, date, title, tags } = content
  const basePath = path.split('/')[0]

  return (
    <article className="reading">
      <ReadingProgress />
      <ScrollTopAndComment />
      <header className="article-head">
        <Link className="back" href={`/${basePath}`}>
          <Icon name="left" size={16} />
          全部文章
        </Link>
        <h1>
          {title}
          <Scrawl />
        </h1>
        <div className="author">
          {authorDetails.map((author) => (
            <Link href={author.twitter || '/about'} key={author.name}>
              {author.avatar && (
                <Image
                  src={author.avatar}
                  className="avatar"
                  alt=""
                  width={80}
                  height={80}
                  sizes="40px"
                  quality={85}
                />
              )}
              {author.name}
            </Link>
          ))}
          <PostMeta post={content} />
        </div>
        <PostTags tags={tags} />
      </header>
      <div className="reader">
        <TOCSidebar />
        <div className="post-text" id="post-body">
          {children}
        </div>
      </div>
      <div className="article-end">
        <div className="references">
          <Link href={editUrl(filePath)}>
            <Icon name="github" size={17} />
            查看原文
          </Link>
          {siteMetadata.comments && (
            <Link
              href={`${siteMetadata.siteRepo}/discussions?discussions_q=${encodeURIComponent(path)}`}
            >
              <Icon name="chat" size={17} />
              查看讨论
              <Icon name="upRight" size={15} />
            </Link>
          )}
        </div>
        {siteMetadata.comments && (
          <section aria-label="评论" className="discussion" id="comment">
            <Comments />
          </section>
        )}
        {(next || prev) && (
          <nav className="neighbors" aria-label="相邻文章">
            {prev ? (
              <Link href={`/${prev.path}`}>
                <small>上一篇</small>
                {prev.title}
              </Link>
            ) : (
              <span />
            )}
            {next ? (
              <Link href={`/${next.path}`}>
                <small>下一篇</small>
                {next.title}
              </Link>
            ) : (
              <span />
            )}
          </nav>
        )}
      </div>
    </article>
  )
}
