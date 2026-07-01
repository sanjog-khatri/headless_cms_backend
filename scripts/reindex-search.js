'use strict';

/**
 * Forces every post's search_vector column to be recomputed and ensures
 * the GIN index exists. The posts table trigger (see migration 002) keeps
 * search_vector current automatically on every insert/update going
 * forward — this script is only needed once (initial deploy) or after a
 * bulk import that bypassed the application layer.
 *
 * Usage: node scripts/reindex-search.js
 */

const { pool, closePool } = require('../src/config/database');

async function main() {
  console.log('[reindex] recomputing search_vector for all posts...');

  const { rowCount } = await pool.query(`
    UPDATE posts SET search_vector =
      setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
      setweight(to_tsvector('english', coalesce(excerpt, '')), 'B') ||
      setweight(to_tsvector('english', coalesce(content, '')), 'C');
  `);

  console.log(`[reindex] updated ${rowCount} post(s).`);

  console.log('[reindex] ensuring GIN index exists...');
  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_posts_search_vector ON posts USING GIN (search_vector);
  `);

  console.log('[reindex] done.');
}

main()
  .then(() => closePool())
  .catch((err) => {
    console.error('[reindex] failed:', err);
    process.exitCode = 1;
    return closePool();
  });
