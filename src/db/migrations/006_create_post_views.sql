-- 006_create_post_views.sql
-- One row per pageview. ip_hash is a SHA-256 hash (never the raw IP) so we
-- can dedupe/rate-limit view counts without storing PII.

CREATE TABLE IF NOT EXISTS post_views (
  id        BIGSERIAL PRIMARY KEY,
  post_id   UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  viewed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ip_hash   VARCHAR(64) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_post_views_post_id ON post_views (post_id);
CREATE INDEX IF NOT EXISTS idx_post_views_viewed_at ON post_views (viewed_at);
