'use strict';

/**
 * Cursor-based pagination using a base64-encoded `published_at,id` cursor.
 * Cursor pagination is preferred over OFFSET for a blog feed because the
 * post list keeps shifting as new posts publish — OFFSET would skip/repeat
 * rows; a cursor on (published_at, id) does not.
 */

function encodeCursor(publishedAt, id) {
  const raw = `${new Date(publishedAt).toISOString()}|${id}`;
  return Buffer.from(raw, 'utf8').toString('base64url');
}

function decodeCursor(cursor) {
  try {
    const raw = Buffer.from(cursor, 'base64url').toString('utf8');
    const [publishedAt, id] = raw.split('|');
    if (!publishedAt || !id) return null;
    return { publishedAt, id };
  } catch {
    return null;
  }
}

/**
 * Builds the WHERE clause fragment + params needed to fetch the page
 * *after* a given cursor, ordered by published_at DESC, id DESC.
 * @param {string|null} cursor
 * @param {number} paramOffset - 1-based index of the next placeholder ($N)
 */
function buildCursorWhere(cursor, paramOffset) {
  if (!cursor) return { clause: '', params: [] };

  const decoded = decodeCursor(cursor);
  if (!decoded) return { clause: '', params: [] };

  return {
    clause: `AND (published_at, id) < ($${paramOffset}, $${paramOffset + 1})`,
    params: [decoded.publishedAt, decoded.id],
  };
}

function buildPageInfo(rows, limit) {
  const hasMore = rows.length > limit;
  const pageRows = hasMore ? rows.slice(0, limit) : rows;
  const lastRow = pageRows[pageRows.length - 1];

  return {
    rows: pageRows,
    hasMore,
    nextCursor: lastRow ? encodeCursor(lastRow.published_at, lastRow.id) : null,
  };
}

module.exports = { encodeCursor, decodeCursor, buildCursorWhere, buildPageInfo };
