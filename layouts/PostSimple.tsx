import { ReactNode } from 'react'
import { formatDate } from 'lib/formatDate'
import { CoreContent } from 'pliny/utils/contentlayer'
import type { Authors } from 'contentlayer/generated'
import type { AnyBlog } from '@/lib/posts'
import { localizePath, type Locale } from '@/lib/i18n'
import Comments from '@/components/Comments'
import Link from '@/components/Link'
import PageTitle from '@/components/PageTitle'
import SectionContainer from '@/components/SectionContainer'
import StatusSymbolSprite from '@/components/StatusSymbolSprite'
import siteMetadata from '@/data/siteMetadata'
import ScrollTopAndComment from '@/components/ScrollTopAndComment'

interface LayoutProps {
  content: CoreContent<AnyBlog>
  authorDetails?: CoreContent<Authors>[]
  children: ReactNode
  next?: { path: string; title: string }
  prev?: { path: string; title: string }
  locale?: Locale
  untranslated?: boolean
}

export default function PostLayout({ content, next, prev, locale = 'zh', children }: LayoutProps) {
  const { path, date, title } = content

  return (
    <SectionContainer>
      <StatusSymbolSprite />
      <ScrollTopAndComment />
      <article>
        <div>
          <header>
            <div className="space-y-1 border-b border-gray-200 pb-10 text-center dark:border-gray-700">
              <dl>
                <div>
                  <dt className="sr-only">Published on</dt>
                  <dd className="text-base font-medium leading-6 text-gray-500 dark:text-gray-400">
                    <time dateTime={date}>{formatDate(date, siteMetadata.locale)}</time>
                  </dd>
                </div>
              </dl>
              <div>
                <PageTitle>{title}</PageTitle>
              </div>
            </div>
          </header>
          <div className="grid-rows-[auto_1fr] divide-y divide-gray-200 pb-8 dark:divide-gray-700 xl:divide-y-0">
            <div className="divide-y divide-gray-200 dark:divide-gray-700 xl:col-span-3 xl:row-span-2 xl:pb-0">
              <div className="post-text pb-8 pt-10">{children}</div>
            </div>
            {siteMetadata.comments && (
              <div className="pb-6 pt-6 text-center text-gray-700 dark:text-gray-300" id="comment">
                <Comments term={path} />
              </div>
            )}
            <footer>
              <div className="flex flex-col text-sm font-medium sm:flex-row sm:justify-between sm:text-base">
                {prev && prev.path && (
                  <div className="pt-4 xl:pt-8">
                    <Link
                      href={localizePath(`/${prev.path}`, locale)}
                      className="text-primary-500 hover:text-primary-600 dark:hover:text-primary-400 [.gradient_&]:text-pink-500 [.gradient_&]:hover:text-pink-600 dark:[.gradient_&]:hover:text-pink-400"
                      aria-label={`Previous post: ${prev.title}`}
                    >
                      &larr; {prev.title}
                    </Link>
                  </div>
                )}
                {next && next.path && (
                  <div className="pt-4 xl:pt-8">
                    <Link
                      href={localizePath(`/${next.path}`, locale)}
                      className="text-primary-500 hover:text-primary-600 dark:hover:text-primary-400 [.gradient_&]:text-pink-500 [.gradient_&]:hover:text-pink-600 dark:[.gradient_&]:hover:text-pink-400"
                      aria-label={`Next post: ${next.title}`}
                    >
                      {next.title} &rarr;
                    </Link>
                  </div>
                )}
              </div>
            </footer>
          </div>
        </div>
      </article>
    </SectionContainer>
  )
}
