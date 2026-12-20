import MomentsFeed, { type Moment } from '@/components/MomentsFeed'
import { database } from '@/lib/db'
import { getMessages, type Locale } from '@/lib/i18n'

async function loadInitialMoments(): Promise<Moment[] | null> {
  if (!database) return null
  try {
    const rows = await database`
      SELECT id::text, body, body_en, attachment_type, attachment_title, attachment_title_en,
             attachment_subtitle, attachment_subtitle_en,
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

export default async function MomentsView({ locale }: { locale: Locale }) {
  const initialMoments = await loadInitialMoments()
  const t = getMessages(locale)

  return (
    <section className="column inner moments-page">
      <div className="page-head">
        <h1>{t.momentsTitle}</h1>
        <p>{t.momentsSubtitle}</p>
      </div>
      <MomentsFeed initialMoments={initialMoments} locale={locale} />
    </section>
  )
}
