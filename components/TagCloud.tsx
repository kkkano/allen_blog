import Link from './Link'
import type { CSSProperties } from 'react'
import type { rankedTags } from 'lib/tags'

export default function TagCloud({ tags }: { tags: typeof rankedTags }) {
  if (!tags.length) return <p>暂无标签</p>
  return (
    <div className="cloud">
      {tags.map(({ label, key, count }) => (
        <Link
          href={`/tags/${key}`}
          key={key}
          style={{ '--weight': Math.min(12, count) } as CSSProperties}
        >
          {label} <sup>{count}</sup>
        </Link>
      ))}
    </div>
  )
}
