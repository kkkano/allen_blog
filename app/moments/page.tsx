import MomentsFeed from '@/components/MomentsFeed'
import { genPageMetadata } from 'app/seo'

export const metadata = genPageMetadata({
  title: '片刻',
  description: 'Allen 的片刻记录。',
  robots: { index: false, follow: false },
})

export default function MomentsPage() {
  return (
    <section className="column inner moments-page">
      <div className="page-head">
        <h1>片刻</h1>
        <p>先记下来，想明白了再说。</p>
      </div>
      <MomentsFeed />
    </section>
  )
}
