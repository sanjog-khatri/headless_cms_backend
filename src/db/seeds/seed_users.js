'use strict';

/**
 * Seeds a single admin user so you can log in immediately after deploy.
 * Usage: node src/db/seeds/seed_users.js
 */

const bcrypt = require('bcryptjs');
const { pool, closePool } = require('../../config/database');

const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL || 'admin@example.com';
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD || 'ChangeMe123!';
const ADMIN_NAME = process.env.SEED_ADMIN_NAME || 'Site Admin';

async function seedUsers() {
  const existing = await pool.query('SELECT id FROM users WHERE email = $1', [ADMIN_EMAIL]);
  if (existing.rowCount > 0) {
    console.log(`[seed:users] admin "${ADMIN_EMAIL}" already exists, skipping.`);
    return;
  }

  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);

  await pool.query(
    `INSERT INTO users (email, password_hash, name, role)
     VALUES ($1, $2, $3, 'admin')`,
    [ADMIN_EMAIL, passwordHash, ADMIN_NAME]
  );

  console.log(`[seed:users] created admin user: ${ADMIN_EMAIL}`);
  console.log('[seed:users] ⚠️  change the default password immediately after first login.');
}

if (require.main === module) {
  seedUsers()
    .then(() => closePool())
    .catch((err) => {
      console.error(err);
      process.exitCode = 1;
      return closePool();
    });
}

module.exports = { seedUsers };
