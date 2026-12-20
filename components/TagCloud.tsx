import Link from './Link'
import type { CSSProperties } from 'react'
import type { rankedTags } from 'lib/tags'
import { getMessages, localizePath, type Locale } from '@/lib/i18n'

export default function TagCloud({
  tags,
  locale = 'zh',
}: {
  tags: typeof rankedTags
  locale?: Locale
}) {
  const t = getMessages(locale)
  if (!tags.length) return <p>{t.noTags}</p>
  return (
    <div className="cloud">
      {tags.map(({ label, key, count }) => (
        <Link
          href={localizePath(`/tags/${key}`, locale)}
          key={key}
          style={{ '--weight': Math.min(12, count) } as CSSProperties}
        >
          {label} <sup>{count}</sup>
        </Link>
      ))}
    </div>
  )
}
