import MomentsFeed, { type Moment } from '@/components/MomentsFeed'
import { database } from '@/lib/db'
import { genPageMetadata } from 'app/seo'
import { getLocale } from '@/lib/locale.server'
import { getMessages } from '@/lib/i18n'

export const metadata = genPageMetadata({
  title: 'Moments',
  description: 'Allen’s moments and quick notes.',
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
  const [locale, initialMoments] = await Promise.all([getLocale(), loadInitialMoments()])
  const t = getMessages(locale)

  return (
    <section className="column inner moments-page">
      <div className="page-head">
        <h1>{t.momentsTitle}</h1>
        <p>{t.momentsSubtitle}</p>
      </div>
      <MomentsFeed initialMoments={initialMoments} />
    </section>
  )
}
