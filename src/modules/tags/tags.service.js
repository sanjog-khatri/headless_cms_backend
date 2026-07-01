'use strict';

const { query } = require('../../config/database');
const { slugify } = require('../../utils/slugify');

function notFound() {
  const err = new Error('Tag not found');
  err.status = 404;
  return err;
}

/** Lists all tags along with how many published posts use each one. */
async function listTags() {
  const { rows } = await query(`
    SELECT t.id, t.name, t.slug, t.description, t.color_hex,
           COUNT(pt.post_id) AS post_count
    FROM tags t
    LEFT JOIN post_tags pt ON pt.tag_id = t.id
    LEFT JOIN posts p ON p.id = pt.post_id AND p.status = 'published'
    GROUP BY t.id
    ORDER BY t.name ASC;
  `);
  return rows;
}

async function createTag({ name, description, colorHex }) {
  const slug = slugify(name);
  const { rows } = await query(
    `INSERT INTO tags (name, slug, description, color_hex)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [name, slug, description || null, colorHex || '#6366f1']
  );
  return rows[0];
}

async function deleteTag(id) {
  const result = await query('DELETE FROM tags WHERE id = $1', [id]);
  if (result.rowCount === 0) throw notFound();
}

module.exports = { listTags, createTag, deleteTag };
