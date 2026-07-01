'use strict';

const bcrypt = require('bcryptjs');
const { query } = require('../../config/database');

function notFound() {
  const err = new Error('User not found');
  err.status = 404;
  return err;
}

async function getProfile(userId) {
  const { rows } = await query(
    'SELECT id, email, name, role, avatar_url, created_at FROM users WHERE id = $1',
    [userId]
  );
  if (rows.length === 0) throw notFound();
  return rows[0];
}

/**
 * Updates name/avatar, and optionally the password (requires the current
 * password to be supplied and verified first).
 */
async function updateProfile(userId, { name, avatarUrl, currentPassword, newPassword }) {
  const { rows } = await query('SELECT password_hash FROM users WHERE id = $1', [userId]);
  if (rows.length === 0) throw notFound();

  let passwordHash = rows[0].password_hash;

  if (newPassword) {
    if (!currentPassword) {
      const err = new Error('currentPassword is required to set a new password');
      err.status = 400;
      throw err;
    }
    const valid = await bcrypt.compare(currentPassword, passwordHash);
    if (!valid) {
      const err = new Error('Current password is incorrect');
      err.status = 401;
      throw err;
    }
    passwordHash = await bcrypt.hash(newPassword, 12);
  }

  const { rows: updated } = await query(
    `UPDATE users SET
       name = COALESCE($1, name),
       avatar_url = COALESCE($2, avatar_url),
       password_hash = $3,
       updated_at = now()
     WHERE id = $4
     RETURNING id, email, name, role, avatar_url, created_at`,
    [name || null, avatarUrl || null, passwordHash, userId]
  );

  return updated[0];
}

module.exports = { getProfile, updateProfile };
