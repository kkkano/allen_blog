import Link from '@/components/Link'
import Icon from '@/components/Icon'

export default function NotFound() {
  return (
    <section className="column inner">
      <div className="page-head">
        <h1>404 · 页面走丢了</h1>
      </div>
      <Link href="/" className="back">
        <Icon name="left" />
        返回首页
      </Link>
    </section>
  )
}
