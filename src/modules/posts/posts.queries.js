'use strict';

/**
 * Raw, parameterized SQL. No ORM — keeps the hot path (the public post feed)
 * fast and dependency-free, and makes the Postgres full-text-search and
 * tag-overlap queries easy to read and tune directly.
 */

const SEARCH_POSTS = `
  SELECT
    p.id, p.title, p.slug, p.excerpt, p.cover_image_url, p.reading_time_minutes,
    p.published_at, p.meta_title, p.meta_description,
    ts_rank(p.search_vector, plainto_tsquery('english', $1)) AS rank
  FROM posts p
  WHERE p.status = 'published'
    AND p.search_vector @@ plainto_tsquery('english', $1)
  ORDER BY rank DESC, p.published_at DESC
  LIMIT $2 OFFSET $3;
`;

const GET_PAGINATED_POSTS = `
  SELECT DISTINCT
    p.id, p.title, p.slug, p.excerpt, p.cover_image_url, p.reading_time_minutes,
    p.published_at, p.meta_title, p.meta_description
  FROM posts p
  LEFT JOIN post_tags pt ON pt.post_id = p.id
  LEFT JOIN tags t ON t.id = pt.tag_id
  WHERE p.status = 'published'
    AND ($1::text IS NULL OR t.slug = $1)
    AND (
      ($2::timestamptz IS NULL AND $3::uuid IS NULL)
      OR (p.published_at, p.id) < ($2::timestamptz, $3::uuid)
    )
  ORDER BY p.published_at DESC, p.id DESC
  LIMIT $4;
`;

const GET_POST_BY_SLUG = `
  SELECT
    p.*,
    u.name AS author_name, u.avatar_url AS author_avatar_url,
    COALESCE(
      json_agg(json_build_object('id', t.id, 'name', t.name, 'slug', t.slug))
        FILTER (WHERE t.id IS NOT NULL),
      '[]'
    ) AS tags
  FROM posts p
  JOIN users u ON u.id = p.author_id
  LEFT JOIN post_tags pt ON pt.post_id = p.id
  LEFT JOIN tags t ON t.id = pt.tag_id
  WHERE p.slug = $1
  GROUP BY p.id, u.name, u.avatar_url;
`;

const GET_TAG_IDS_FOR_POST = `
  SELECT tag_id FROM post_tags WHERE post_id = $1;
`;

const GET_RELATED = `
  SELECT
    p.id, p.title, p.slug, p.excerpt, p.cover_image_url, p.reading_time_minutes,
    p.published_at, COUNT(*) AS shared_tags
  FROM posts p
  JOIN post_tags pt ON pt.post_id = p.id
  WHERE pt.tag_id = ANY($1::uuid[])
    AND p.id != $2
    AND p.status = 'published'
  GROUP BY p.id
  ORDER BY shared_tags DESC, p.published_at DESC
  LIMIT $3;
`;

const INSERT_POST = `
  INSERT INTO posts
    (title, slug, content, excerpt, cover_image_url, author_id, status,
     reading_time_minutes, toc_json, meta_title, meta_description,
     canonical_url, og_image_url, schema_type)
  VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
  RETURNING *;
`;

const UPDATE_POST = `
  UPDATE posts SET
    title = $1, slug = $2, content = $3, excerpt = $4, cover_image_url = $5,
    reading_time_minutes = $6, toc_json = $7, meta_title = $8,
    meta_description = $9, canonical_url = $10, og_image_url = $11,
    schema_type = $12
  WHERE id = $13
  RETURNING *;
`;

const PUBLISH_POST = `
  UPDATE posts SET status = 'published', published_at = COALESCE(published_at, now())
  WHERE id = $1
  RETURNING *;
`;

const UNPUBLISH_POST = `
  UPDATE posts SET status = 'draft'
  WHERE id = $1
  RETURNING *;
`;

const DELETE_POST = `
  DELETE FROM posts WHERE id = $1;
`;

const SET_POST_TAGS = `
  DELETE FROM post_tags WHERE post_id = $1;
`;

const INSERT_POST_TAG = `
  INSERT INTO post_tags (post_id, tag_id) VALUES ($1, $2) ON CONFLICT DO NOTHING;
`;

const INSERT_POST_VIEW = `
  INSERT INTO post_views (post_id, ip_hash) VALUES ($1, $2);
`;

const GET_ALL_PUBLISHED_FOR_SITEMAP = `
  SELECT slug, published_at, updated_at FROM posts
  WHERE status = 'published'
  ORDER BY published_at DESC;
`;

const GET_ALL_PUBLISHED_FOR_RSS = `
  SELECT title, slug, excerpt, content, published_at, u.name AS author_name
  FROM posts p
  JOIN users u ON u.id = p.author_id
  WHERE p.status = 'published'
  ORDER BY p.published_at DESC
  LIMIT $1;
`;

module.exports = {
  SEARCH_POSTS,
  GET_PAGINATED_POSTS,
  GET_POST_BY_SLUG,
  GET_TAG_IDS_FOR_POST,
  GET_RELATED,
  INSERT_POST,
  UPDATE_POST,
  PUBLISH_POST,
  UNPUBLISH_POST,
  DELETE_POST,
  SET_POST_TAGS,
  INSERT_POST_TAG,
  INSERT_POST_VIEW,
  GET_ALL_PUBLISHED_FOR_SITEMAP,
  GET_ALL_PUBLISHED_FOR_RSS,
};
