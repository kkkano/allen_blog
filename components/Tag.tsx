import Link from './Link'
import { slug } from 'github-slugger'

export default function Tag({ text }: { text: string }) {
  return <Link href={`/tags/${slug(text)}`}>{text}</Link>
}
