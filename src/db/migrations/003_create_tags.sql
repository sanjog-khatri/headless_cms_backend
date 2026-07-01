-- 003_create_tags.sql

CREATE TABLE IF NOT EXISTS tags (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        VARCHAR(60) NOT NULL UNIQUE,
  slug        VARCHAR(70) NOT NULL UNIQUE,
  description VARCHAR(200),
  color_hex   VARCHAR(7) DEFAULT '#6366f1',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_tags_slug ON tags (slug);
