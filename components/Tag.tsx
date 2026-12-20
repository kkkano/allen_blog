import Link from './Link'
import { slug } from 'github-slugger'
import { formatTagLabel } from 'lib/formatTagLabel'
import { localizePath, type Locale } from '@/lib/i18n'

export default function Tag({ text, locale = 'zh' }: { text: string; locale?: Locale }) {
  return (
    <Link href={localizePath(`/tags/${slug(text)}`, locale)} prefetch={false}>
      {formatTagLabel(text)}
    </Link>
  )
}
