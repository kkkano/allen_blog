import MomentsFeed, { type Moment } from '@/components/MomentsFeed'
import { database } from '@/lib/db'
import { genPageMetadata } from 'app/seo'

export const revalidate = 60

export const metadata = genPageMetadata({
  title: '片刻',
  description: 'Allen 的片刻记录。',
  robots: { index: false, follow: false },
})

async function loadInitialMoments(): Promise<Moment[] | null> {
  if (!database) return null
  try {
    const rows = await database`
      SELECT id::text, body, attachment_type, attachment_title, attachment_subtitle,
             attachment_url, attachment_image_url, visibility, created_at::text
      FROM moments
      WHERE visibility = 'public'
      ORDER BY created_at DESC, id DESC
      LIMIT 100
    `
    return rows as Moment[]
  } catch {
    return null
  }
}

export default async function MomentsPage() {
  const initialMoments = await loadInitialMoments()

  return (
    <section className="column inner moments-page">
      <div className="page-head">
        <h1>片刻</h1>
        <p>先记下来，想明白了再说。</p>
      </div>
      <MomentsFeed initialMoments={initialMoments} />
    </section>
  )
}
