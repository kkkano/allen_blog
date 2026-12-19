import Link from './Link'
import { slug } from 'github-slugger'
import { formatTagLabel } from 'lib/formatTagLabel'

export default function Tag({ text }: { text: string }) {
  return (
    <Link href={`/tags/${slug(text)}`} prefetch={false}>
      {formatTagLabel(text)}
    </Link>
  )
}
