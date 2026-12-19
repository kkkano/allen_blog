import { ReactNode } from 'react'
import { CoreContent } from 'pliny/utils/contentlayer'
import type { Authors } from 'contentlayer/generated'
import type { AnyBlog } from '@/lib/posts'
import { getMessages, type Locale } from '@/lib/i18n'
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
  content: CoreContent<AnyBlog>
  authorDetails: CoreContent<Authors>[]
  next?: { path: string; title: string }
  prev?: { path: string; title: string }
  locale?: Locale
  untranslated?: boolean
  children: ReactNode
}

export default function PostLayout({
  content,
  authorDetails,
  next,
  prev,
  locale = 'zh',
  untranslated = false,
  children,
}: LayoutProps) {
  const { filePath, path, title, tags } = content
  const basePath = path.split('/')[0]
  const t = getMessages(locale)

  return (
    <article className="reading">
      <ReadingProgress />
      <ScrollTopAndComment />
      <header className="article-head">
        <Link className="back" href={`/${basePath}`}>
          <Icon name="left" size={16} />
          {t.allPosts}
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
          <PostMeta post={content} locale={locale} />
        </div>
        <PostTags tags={tags} locale={locale} />
      </header>
      <div className="reader">
        <TOCSidebar />
        <div className="post-text" id="post-body">
          {untranslated && t.untranslatedNotice && (
            <p className="translation-notice">{t.untranslatedNotice}</p>
          )}
          {children}
        </div>
      </div>
      <div className="article-end">
        <div className="references">
          <Link href={editUrl(filePath)}>
            <Icon name="github" size={17} />
            {t.viewSource}
          </Link>
          {siteMetadata.comments && (
            <Link
              href={`${siteMetadata.siteRepo}/discussions?discussions_q=${encodeURIComponent(path)}`}
            >
              <Icon name="chat" size={17} />
              {t.viewDiscussion}
              <Icon name="upRight" size={15} />
            </Link>
          )}
        </div>
        {siteMetadata.comments && (
          <section aria-label={t.commentsAria} className="discussion" id="comment">
            <Comments />
          </section>
        )}
        {(next || prev) && (
          <nav className="neighbors" aria-label={t.neighborsAria}>
            {prev ? (
              <Link href={`/${prev.path}`}>
                <small>{t.prevPost}</small>
                {prev.title}
              </Link>
            ) : (
              <span />
            )}
            {next ? (
              <Link href={`/${next.path}`}>
                <small>{t.nextPost}</small>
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
