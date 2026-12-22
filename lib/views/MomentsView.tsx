import MomentsFeed from '@/components/MomentsFeed'
import { database } from '@/lib/db'
import { getMessages, type Locale } from '@/lib/i18n'
import { normalizeMomentImages, type Moment } from '@/lib/moments'

async function loadInitialMoments(): Promise<Moment[] | null> {
  if (!database) return null
  try {
    const rows = await database`
      SELECT id::text, body, body_en, images, attachment_type, attachment_title, attachment_title_en,
             attachment_subtitle, attachment_subtitle_en,
             attachment_url, attachment_image_url, visibility, created_at::text
      FROM moments
      WHERE visibility = 'public'
      ORDER BY created_at DESC, id DESC
      LIMIT 100
    `
    return rows.map((row) => ({
      ...(row as Omit<Moment, 'images'>),
      images: normalizeMomentImages((row as Record<string, unknown>).images),
    }))
  } catch (err) {
    // During the first Vercel deploy before postbuild adds the images column, fall back
    // to selecting legacy columns so /moments still prerenders existing entries via SSR.
    const code = typeof err === 'object' && err !== null && 'code' in err ? String(err.code) : ''
    if (code === '42703') {
      try {
        const legacyRows = await database`
          SELECT id::text, body, body_en, attachment_type, attachment_title, attachment_title_en,
                 attachment_subtitle, attachment_subtitle_en,
                 attachment_url, attachment_image_url, visibility, created_at::text
          FROM moments
          WHERE visibility = 'public'
          ORDER BY created_at DESC, id DESC
          LIMIT 100
        `
        return legacyRows.map((row) => ({
          ...(row as Omit<Moment, 'images'>),
          images: [],
        }))
      } catch {
        return null
      }
    }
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
