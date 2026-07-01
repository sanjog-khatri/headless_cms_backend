-- 005_create_media.sql
-- Tracks every file uploaded to Supabase Storage so it can be reused,
-- attributed, and given alt text for accessibility/SEO.

CREATE TABLE IF NOT EXISTS media (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  filename    VARCHAR(255) NOT NULL,
  url         TEXT NOT NULL,
  mime_type   VARCHAR(100) NOT NULL,
  size_bytes  BIGINT NOT NULL,
  alt_text    VARCHAR(255),
  uploaded_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_media_uploaded_by ON media (uploaded_by);
