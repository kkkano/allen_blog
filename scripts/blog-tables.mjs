import { readFile } from 'node:fs/promises'
import { neon } from '@neondatabase/serverless'

const migration = new URL('../migrations/001_moments_analytics.sql', import.meta.url)

export async function ensureBlogTables() {
  const { DATABASE_URL, NEON_PROJECT_ID } = process.env
  if (!DATABASE_URL) throw new Error('Missing production DATABASE_URL')
  if (NEON_PROJECT_ID && NEON_PROJECT_ID !== 'autumn-poetry-98120219') {
    throw new Error('Expected the allen-moments Neon project')
  }

  const sql = neon(DATABASE_URL)
  const [schema] = await sql`
    SELECT to_regclass('public.moments') IS NOT NULL
       AND to_regclass('public.visitor_events') IS NOT NULL
       AND to_regclass('public.admin_sessions') IS NOT NULL AS ready,
       (
         SELECT count(*) = 3
         FROM information_schema.columns
         WHERE table_schema = 'public'
           AND table_name = 'moments'
           AND column_name IN ('body_en', 'attachment_title_en', 'attachment_subtitle_en')
       ) AS moments_i18n_ready
  `
  if (!schema.ready) {
    // The HTTP driver wraps this batch in a transaction. The SQL file also runs in the Neon editor.
    const script = await readFile(migration, 'utf8')
    const statements = script
      .trim()
      .split(/;\s*(?:\r?\n|$)/)
      .filter(Boolean)
    if (statements.shift() !== 'BEGIN' || statements.pop() !== 'COMMIT') {
      throw new Error('Expected a single transaction in the blog migration')
    }
    await sql.transaction([
      sql`SELECT pg_advisory_xact_lock(74480939)`,
      sql`SET LOCAL search_path TO public`,
      ...statements.map((statement) => sql.query(statement)),
    ])
  }
  if (!schema.moments_i18n_ready) {
    await sql`
      ALTER TABLE public.moments
        ADD COLUMN IF NOT EXISTS body_en TEXT,
        ADD COLUMN IF NOT EXISTS attachment_title_en TEXT,
        ADD COLUMN IF NOT EXISTS attachment_subtitle_en TEXT
    `
  }

  // Verify the deployed schema without loading any private rows into the build.
  await sql.transaction(
    [
      sql`SELECT id, body, body_en, attachment_type, attachment_title, attachment_title_en,
        attachment_subtitle, attachment_subtitle_en,
        attachment_url, attachment_image_url, visibility, created_at FROM public.moments LIMIT 0`,
      sql`SELECT id, visitor_id, event_type, path, target, duration_ms, created_at
        FROM public.visitor_events LIMIT 0`,
      sql`SELECT token_hash, github_id, expires_at FROM public.admin_sessions LIMIT 0`,
    ],
    { readOnly: true }
  )
  console.log('Verified moments, visitor_events and admin_sessions')
}
