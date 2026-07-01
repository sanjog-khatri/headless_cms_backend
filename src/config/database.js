'use strict';

const { Pool } = require('pg');
const env = require('./env');

const pool = new Pool({
  connectionString: env.DATABASE_URL,
  ssl: env.DATABASE_SSL ? { rejectUnauthorized: false } : false,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

pool.on('error', (err) => {
  // Idle client errors should never crash the process.
  console.error('[db] Unexpected error on idle client', err);
});

/**
 * Run a parameterized query against the pool.
 * @param {string} text - SQL text with $1, $2... placeholders
 * @param {Array} params
 */
async function query(text, params = []) {
  const start = Date.now();
  try {
    const result = await pool.query(text, params);
    if (env.NODE_ENV === 'development') {
      const duration = Date.now() - start;
      console.log('[db] query', { text, duration, rows: result.rowCount });
    }
    return result;
  } catch (err) {
    console.error('[db] query error', { text, error: err.message });
    throw err;
  }
}

/**
 * Get a raw client for multi-statement transactions.
 * Caller is responsible for client.release().
 */
async function getClient() {
  const client = await pool.connect();
  return client;
}

/**
 * Convenience wrapper to run a callback inside a transaction.
 * Automatically commits on success, rolls back on error.
 */
async function withTransaction(callback) {
  const client = await getClient();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function closePool() {
  await pool.end();
}

module.exports = { pool, query, getClient, withTransaction, closePool };
