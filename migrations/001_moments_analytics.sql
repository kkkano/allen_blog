BEGIN;

CREATE TABLE IF NOT EXISTS moments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  body TEXT NOT NULL DEFAULT '',
  body_en TEXT,
  images JSONB NOT NULL DEFAULT '[]'::jsonb,
  attachment_type TEXT,
  attachment_title TEXT,
  attachment_title_en TEXT,
  attachment_subtitle TEXT,
  attachment_subtitle_en TEXT,
  attachment_url TEXT,
  attachment_image_url TEXT,
  visibility TEXT NOT NULL DEFAULT 'public'
    CHECK (visibility IN ('public', 'private')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (char_length(body) <= 3000),
  CHECK (body_en IS NULL OR char_length(body_en) <= 3000),
  CHECK (jsonb_typeof(images) = 'array' AND jsonb_array_length(images) <= 9),
  CHECK (attachment_title_en IS NULL OR char_length(attachment_title_en) <= 160),
  CHECK (attachment_subtitle_en IS NULL OR char_length(attachment_subtitle_en) <= 240),
  CHECK (
    char_length(btrim(body)) > 0
    OR char_length(btrim(COALESCE(body_en, ''))) > 0
    OR char_length(btrim(COALESCE(attachment_title, ''))) > 0
    OR char_length(btrim(COALESCE(attachment_title_en, ''))) > 0
    OR jsonb_array_length(images) > 0
  ),
  CHECK (
    attachment_type IS NULL
    OR attachment_type IN ('film', 'music', 'book', 'link')
  )
);

CREATE INDEX IF NOT EXISTS moments_created_at_idx
  ON moments (created_at DESC);

CREATE TABLE IF NOT EXISTS visitor_events (
  id BIGSERIAL PRIMARY KEY,
  visitor_id UUID NOT NULL,
  event_type TEXT NOT NULL
    CHECK (event_type IN ('page_view', 'page_time', 'click', 'newsletter_submit')),
  path TEXT NOT NULL,
  target TEXT,
  duration_ms INTEGER
    CHECK (duration_ms IS NULL OR duration_ms BETWEEN 0 AND 86400000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS visitor_events_created_at_idx
  ON visitor_events (created_at DESC);

CREATE INDEX IF NOT EXISTS visitor_events_visitor_created_at_idx
  ON visitor_events (visitor_id, created_at DESC);

CREATE TABLE IF NOT EXISTS admin_sessions (
  token_hash TEXT PRIMARY KEY,
  github_id TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL
);

COMMIT;
