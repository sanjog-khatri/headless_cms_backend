'use strict';

/**
 * Simple, dependency-free migration runner.
 * Tracks applied migrations in a `schema_migrations` table so re-running
 * this script is always safe (idempotent) — only new files get executed.
 *
 * Usage: node src/db/migrate.js
 */

const fs = require('fs');
const path = require('path');
const { pool, closePool } = require('../config/database');

const MIGRATIONS_DIR = path.join(__dirname, 'migrations');

async function ensureMigrationsTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      filename   VARCHAR(255) PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `);
}

async function getAppliedMigrations() {
  const { rows } = await pool.query('SELECT filename FROM schema_migrations');
  return new Set(rows.map((r) => r.filename));
}

async function runMigrations() {
  await ensureMigrationsTable();
  const applied = await getAppliedMigrations();

  const files = fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith('.sql'))
    .sort(); // 001_, 002_... ensures correct order

  let ranCount = 0;

  for (const file of files) {
    if (applied.has(file)) {
      console.log(`[migrate] skip (already applied): ${file}`);
      continue;
    }

    const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(sql);
      await client.query('INSERT INTO schema_migrations (filename) VALUES ($1)', [file]);
      await client.query('COMMIT');
      console.log(`[migrate] applied: ${file}`);
      ranCount += 1;
    } catch (err) {
      await client.query('ROLLBACK');
      console.error(`[migrate] FAILED on ${file}:`, err.message);
      throw err;
    } finally {
      client.release();
    }
  }

  console.log(`[migrate] done. ${ranCount} migration(s) applied, ${files.length} total.`);
}

if (require.main === module) {
  runMigrations()
    .then(() => closePool())
    .catch((err) => {
      console.error(err);
      process.exitCode = 1;
      return closePool();
    });
}

module.exports = { runMigrations };
