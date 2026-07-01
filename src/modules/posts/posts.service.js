'use strict';

const crypto = require('crypto');
const { query, withTransaction } = require('../../config/database');
const { generateUniqueSlug } = require('../../utils/slugify');
const { calculateReadingTime } = require('../../utils/readingTime');
const { extractTOC } = require('../../utils/tableOfContents');
const { extractExcerpt } = require('../../utils/excerptExtractor');
const Q = require('./posts.queries');

function notFound(message = 'Post not found') {
  const err = new Error(message);
  err.status = 404;
  return err;
}

/**
 * Creates a draft post. Computes slug, reading time, TOC, and excerpt
 * automatically so editors never have to fill those in by hand.
 */
async function createPost(data, authorId) {
  return withTransaction(async (client) => {
    const slug = await generateUniqueSlug(data.title, client);
    const reading = calculateReadingTime(data.content);
    const toc = extractTOC(data.content);
    const excerpt = data.excerpt || extractExcerpt(data.content);

    const { rows } = await client.query(Q.INSERT_POST, [
      data.title,
      slug,
      data.content,
      excerpt,
      data.coverImageUrl || null,
      authorId,
      'draft',
      reading.minutes,
      JSON.stringify(toc),
      data.metaTitle || data.title.slice(0, 70),
      data.metaDescription || excerpt.slice(0, 160),
      data.canonicalUrl || null,
      data.ogImageUrl || null,
      data.schemaType || 'BlogPosting',
    ]);

    const post = rows[0];

    if (Array.isArray(data.tagIds) && data.tagIds.length > 0) {
      await setPostTags(client, post.id, data.tagIds);
    }

    return post;
  });
}

/** Recomputes derived SEO fields and updates a post in place. */
async function updatePost(id, data) {
  return withTransaction(async (client) => {
    const slug = data.title
      ? await generateUniqueSlug(data.title, client, id)
      : data.slug;
    const reading = calculateReadingTime(data.content);
    const toc = extractTOC(data.content);
    const excerpt = data.excerpt || extractExcerpt(data.content);

    const { rows } = await client.query(Q.UPDATE_POST, [
      data.title,
      slug,
      data.content,
      excerpt,
      data.coverImageUrl || null,
      reading.minutes,
      JSON.stringify(toc),
      data.metaTitle || data.title.slice(0, 70),
      data.metaDescription || excerpt.slice(0, 160),
      data.canonicalUrl || null,
      data.ogImageUrl || null,
      data.schemaType || 'BlogPosting',
      id,
    ]);

    if (rows.length === 0) throw notFound();

    if (Array.isArray(data.tagIds)) {
      await setPostTags(client, id, data.tagIds);
    }

    return rows[0];
  });
}

async function setPostTags(client, postId, tagIds) {
  await client.query(Q.SET_POST_TAGS, [postId]);
  for (const tagId of tagIds) {
    await client.query(Q.INSERT_POST_TAG, [postId, tagId]);
  }
}

async function publishPost(id) {
  const { rows } = await query(Q.PUBLISH_POST, [id]);
  if (rows.length === 0) throw notFound();
  return rows[0];
}

async function unpublishPost(id) {
  const { rows } = await query(Q.UNPUBLISH_POST, [id]);
  if (rows.length === 0) throw notFound();
  return rows[0];
}

async function deletePost(id) {
  const result = await query(Q.DELETE_POST, [id]);
  if (result.rowCount === 0) throw notFound();
}

/**
 * Returns up to `limit` published posts that share at least one tag with
 * the given post, ranked by shared-tag count then recency.
 */
async function getRelatedPosts(postId, limit = 3) {
  const tagRows = await query(Q.GET_TAG_IDS_FOR_POST, [postId]);
  const tagIds = tagRows.rows.map((r) => r.tag_id);
  if (tagIds.length === 0) return [];

  const { rows } = await query(Q.GET_RELATED, [tagIds, postId, limit]);
  return rows;
}

/**
 * Cursor-paginated published post feed, optionally filtered by tag slug
 * and/or full-text search term.
 */
async function getPaginatedPosts({ cursor = null, limit = 10, tag = null, search = null }) {
  if (search) {
    const offset = cursor ? parseInt(cursor, 10) || 0 : 0;
    const { rows } = await query(Q.SEARCH_POSTS, [search, limit, offset]);
    return {
      posts: rows,
      nextCursor: rows.length === limit ? String(offset + limit) : null,
    };
  }

  const decoded = cursor ? decodeURICursor(cursor) : { publishedAt: null, id: null };
  const { rows } = await query(Q.GET_PAGINATED_POSTS, [
    tag,
    decoded.publishedAt,
    decoded.id,
    limit + 1,
  ]);

  const hasMore = rows.length > limit;
  const pageRows = hasMore ? rows.slice(0, limit) : rows;
  const last = pageRows[pageRows.length - 1];

  return {
    posts: pageRows,
    nextCursor: hasMore && last ? encodeURICursor(last.published_at, last.id) : null,
  };
}

function encodeURICursor(publishedAt, id) {
  return Buffer.from(`${new Date(publishedAt).toISOString()}|${id}`).toString('base64url');
}

function decodeURICursor(cursor) {
  try {
    const [publishedAt, id] = Buffer.from(cursor, 'base64url').toString('utf8').split('|');
    return { publishedAt: publishedAt || null, id: id || null };
  } catch {
    return { publishedAt: null, id: null };
  }
}

/**
 * Fetches a single published post by slug, including author + tags,
 * computes related posts, and records a (non-blocking) view.
 */
async function getPostBySlug(slug, viewerIp) {
  const { rows } = await query(Q.GET_POST_BY_SLUG, [slug]);
  if (rows.length === 0) throw notFound();

  const post = rows[0];

  // Fire-and-forget view tracking — never blocks or fails the response.
  if (viewerIp) {
    const ipHash = crypto.createHash('sha256').update(viewerIp).digest('hex');
    query(Q.INSERT_POST_VIEW, [post.id, ipHash]).catch((err) =>
      console.error('[posts] failed to record view', err.message)
    );
  }

  const related = await getRelatedPosts(post.id, 3);

  return { ...post, related };
}

module.exports = {
  createPost,
  updatePost,
  publishPost,
  unpublishPost,
  deletePost,
  getRelatedPosts,
  getPaginatedPosts,
  getPostBySlug,
};
