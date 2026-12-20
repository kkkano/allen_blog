import Link from '@/components/Link'
import SearchButton from '@/components/SearchButton'
import Icon from '@/components/Icon'
import PostList, { type Entry } from '@/components/PostList'
import { rankedTags, postCount } from 'lib/tags'
import { getMessages, localizePath, type Locale } from '@/lib/i18n'

interface PaginationProps {
  totalPages: number
  currentPage: number
}
interface ListLayoutProps {
  posts: Entry[]
  tag?: string
  initialDisplayPosts?: Entry[]
  pagination?: PaginationProps
  locale?: Locale
}

function Pagination({
  totalPages,
  currentPage,
  base,
  locale = 'zh',
}: { base: string; locale?: Locale } & PaginationProps) {
  if (totalPages < 2) return null
  const t = getMessages(locale)
  const href = (page: number) => localizePath(page === 1 ? base : `${base}/page/${page}`, locale)
  return (
    <nav className="pages" aria-label={t.paginationAria}>
      {currentPage > 1 && (
        <Link aria-label={t.prevPageAria} href={href(currentPage - 1)} rel="prev">
          <Icon name="left" size={17} />
        </Link>
      )}
      {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
        <Link key={page} href={href(page)} aria-current={page === currentPage ? 'page' : undefined}>
          {page}
        </Link>
      ))}
      {currentPage < totalPages && (
        <Link aria-label={t.nextPageAria} href={href(currentPage + 1)} rel="next">
          <Icon name="right" size={17} />
        </Link>
      )}
    </nav>
  )
}

export default function ListLayoutWithTags({
  posts,
  tag,
  initialDisplayPosts,
  pagination,
  locale = 'zh',
}: ListLayoutProps) {
  const t = getMessages(locale)
  const active = rankedTags.find((item) => item.key === tag)
  const filters = rankedTags.slice(0, 5)
  if (active && !filters.includes(active)) filters.push(active)
  return (
    <section className="column inner archive">
      <div className="page-head">
        <h1>{tag ? `# ${active?.label || tag}` : t.allPosts}</h1>
        <SearchButton label />
      </div>
      <div className="filters">
        <Link href={localizePath('/blog', locale)} aria-current={tag ? undefined : 'page'}>
          {t.allFilter} <small>{postCount}</small>
        </Link>
        {filters.map(({ label, key, count }) => (
          <Link
            href={localizePath(`/tags/${key}`, locale)}
            key={key}
            aria-current={key === tag ? 'page' : undefined}
          >
            {label} <small>{count}</small>
          </Link>
        ))}
        <Link href={localizePath('/tags', locale)}>
          {t.moreTags} <Icon name="right" size={14} />
        </Link>
      </div>
      <PostList posts={initialDisplayPosts || posts} locale={locale} />
      {pagination && (
        <Pagination {...pagination} base={tag ? `/tags/${tag}` : '/blog'} locale={locale} />
      )}
    </section>
  )
}
