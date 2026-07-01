-- 002_create_posts.sql
-- Core content table. Holds MDX content plus every field the SEO layer needs:
-- meta tags, canonical URL, OG image, JSON-LD schema type, computed reading time
-- and a precomputed table-of-contents (so the frontend never has to re-parse MDX).

CREATE TABLE IF NOT EXISTS posts (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title                 VARCHAR(200) NOT NULL,
  slug                  VARCHAR(220) NOT NULL UNIQUE,
  content               TEXT NOT NULL,                 -- raw MDX
  excerpt               VARCHAR(300),
  cover_image_url       TEXT,
  author_id             UUID NOT NULL REFERENCES users(id) ON DELETE SET NULL,
  status                VARCHAR(20) NOT NULL DEFAULT 'draft'
                        CHECK (status IN ('draft', 'published', 'archived')),
  reading_time_minutes  INTEGER NOT NULL DEFAULT 0,
  toc_json              JSONB NOT NULL DEFAULT '[]'::jsonb,

  -- SEO
  meta_title            VARCHAR(70),
  meta_description      VARCHAR(160),
  canonical_url         TEXT,
  og_image_url          TEXT,
  schema_type           VARCHAR(30) NOT NULL DEFAULT 'BlogPosting'
                        CHECK (schema_type IN ('Article', 'BlogPosting')),

  -- full-text search (populated by trigger / reindex script)
  search_vector         TSVECTOR,

  published_at          TIMESTAMPTZ,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_posts_slug ON posts (slug);
CREATE INDEX IF NOT EXISTS idx_posts_status_published_at ON posts (status, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_posts_author ON posts (author_id);
CREATE INDEX IF NOT EXISTS idx_posts_search_vector ON posts USING GIN (search_vector);

-- Keep search_vector current automatically on insert/update.
CREATE OR REPLACE FUNCTION posts_search_vector_trigger() RETURNS trigger AS $$
BEGIN
  NEW.search_vector :=
    setweight(to_tsvector('english', coalesce(NEW.title, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(NEW.excerpt, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(NEW.content, '')), 'C');
  RETURN NEW;
END
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_posts_search_vector ON posts;
CREATE TRIGGER trg_posts_search_vector
  BEFORE INSERT OR UPDATE ON posts
  FOR EACH ROW EXECUTE FUNCTION posts_search_vector_trigger();

-- Keep updated_at current automatically.
CREATE OR REPLACE FUNCTION set_updated_at() RETURNS trigger AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_posts_updated_at ON posts;
CREATE TRIGGER trg_posts_updated_at
  BEFORE UPDATE ON posts
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
