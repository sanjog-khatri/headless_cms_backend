'use strict';

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { query } = require('../../config/database');
const env = require('../../config/env');

/** Looks up a user by email. Returns null if not found. */
async function findUserByEmail(email) {
  const { rows } = await query(
    'SELECT id, email, password_hash, name, role FROM users WHERE email = $1',
    [email]
  );
  return rows[0] || null;
}

async function findUserById(id) {
  const { rows } = await query(
    'SELECT id, email, name, role, avatar_url FROM users WHERE id = $1',
    [id]
  );
  return rows[0] || null;
}

/** Verifies plaintext password against the stored bcrypt hash. */
async function verifyPassword(plain, hash) {
  return bcrypt.compare(plain, hash);
}

function signAccessToken(user) {
  return jwt.sign({ sub: user.id, role: user.role, email: user.email }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });
}

function signRefreshToken(user) {
  return jwt.sign({ sub: user.id }, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN,
  });
}

function verifyRefreshToken(token) {
  return jwt.verify(token, env.JWT_REFRESH_SECRET); // throws on invalid/expired
}

/**
 * Full login flow: looks up user, verifies password, issues a token pair.
 * Throws a generic error for both "no such user" and "bad password" so
 * callers can't enumerate which emails are registered.
 */
async function login(email, password) {
  const user = await findUserByEmail(email);
  if (!user) {
    const err = new Error('Invalid email or password');
    err.status = 401;
    throw err;
  }

  const valid = await verifyPassword(password, user.password_hash);
  if (!valid) {
    const err = new Error('Invalid email or password');
    err.status = 401;
    throw err;
  }

  const safeUser = { id: user.id, email: user.email, name: user.name, role: user.role };

  return {
    user: safeUser,
    accessToken: signAccessToken(safeUser),
    refreshToken: signRefreshToken(safeUser),
  };
}

/** Rotates a refresh token into a new access/refresh pair. */
async function refresh(refreshToken) {
  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    const err = new Error('Invalid or expired refresh token');
    err.status = 401;
    throw err;
  }

  const user = await findUserById(payload.sub);
  if (!user) {
    const err = new Error('User no longer exists');
    err.status = 401;
    throw err;
  }

  return {
    accessToken: signAccessToken(user),
    refreshToken: signRefreshToken(user),
  };
}

module.exports = {
  findUserByEmail,
  findUserById,
  verifyPassword,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  login,
  refresh,
};
