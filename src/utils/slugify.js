'use strict';

/**
 * Converts a string into a URL-safe slug:
 * lowercase -> strip diacritics/special chars -> spaces to hyphens -> trim hyphens.
 */
function slugify(input) {
  return String(input)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '') // strip accents
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * Generates a slug guaranteed to be unique in the `posts` table by
 * appending -2, -3, etc. on collision.
 * @param {string} title
 * @param {import('pg').Pool|import('pg').PoolClient} db - object with a .query method
 * @param {string|null} excludeId - post id to exclude (for updates to the same post)
 */
async function generateUniqueSlug(title, db, excludeId = null) {
  const base = slugify(title) || 'post';
  let candidate = base;
  let counter = 2;

  // eslint-disable-next-line no-constant-condition
  while (true) {
    const { rows } = await db.query(
      excludeId
        ? 'SELECT id FROM posts WHERE slug = $1 AND id != $2'
        : 'SELECT id FROM posts WHERE slug = $1',
      excludeId ? [candidate, excludeId] : [candidate]
    );

    if (rows.length === 0) return candidate;

    candidate = `${base}-${counter}`;
    counter += 1;
  }
}

module.exports = slugify;
module.exports.slugify = slugify;
module.exports.generateUniqueSlug = generateUniqueSlug;
