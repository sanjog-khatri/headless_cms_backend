'use strict';

require('dotenv').config();

/**
 * Fail-fast environment validation.
 * Anything required that is missing throws immediately on boot,
 * rather than failing confusingly later inside a request handler.
 */
const REQUIRED_VARS = ['DATABASE_URL', 'JWT_SECRET', 'JWT_REFRESH_SECRET'];

function requireEnv(name, fallback) {
  const value = process.env[name];
  if (value === undefined || value === '') {
    if (fallback !== undefined) return fallback;
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

// Validate required vars exist before building the config object.
for (const key of REQUIRED_VARS) {
  if (!process.env[key]) {
    // Allow tests to run without a real DB/secrets configured.
    if (process.env.NODE_ENV !== 'test') {
      throw new Error(
        `[env] Missing required environment variable "${key}". ` +
          'Copy .env.example to .env and fill in real values.'
      );
    }
  }
}

const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: parseInt(process.env.PORT || '4000', 10),

  DATABASE_URL: requireEnv('DATABASE_URL', 'postgresql://localhost:5432/blog_dev'),
  DATABASE_SSL: process.env.DATABASE_SSL === 'true',

  JWT_SECRET: requireEnv('JWT_SECRET', 'dev-secret-not-for-production'),
  JWT_REFRESH_SECRET: requireEnv('JWT_REFRESH_SECRET', 'dev-refresh-secret-not-for-production'),
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '15m',
  JWT_REFRESH_EXPIRES_IN: process.env.JWT_REFRESH_EXPIRES_IN || '7d',

  SUPABASE_URL: process.env.SUPABASE_URL || '',
  SUPABASE_SERVICE_KEY: process.env.SUPABASE_SERVICE_KEY || '',
  SUPABASE_STORAGE_BUCKET: process.env.SUPABASE_STORAGE_BUCKET || 'media',

  FRONTEND_URL: process.env.FRONTEND_URL || 'http://localhost:3000',
  SITE_URL: process.env.SITE_URL || 'http://localhost:3000',
  SITE_NAME: process.env.SITE_NAME || 'My Blog',

  OG_IMAGE_CACHE_DIR: process.env.OG_IMAGE_CACHE_DIR || './cache/og-images',

  LOGIN_RATE_LIMIT_WINDOW_MS: parseInt(process.env.LOGIN_RATE_LIMIT_WINDOW_MS || '900000', 10),
  LOGIN_RATE_LIMIT_MAX: parseInt(process.env.LOGIN_RATE_LIMIT_MAX || '5', 10),
  API_RATE_LIMIT_WINDOW_MS: parseInt(process.env.API_RATE_LIMIT_WINDOW_MS || '60000', 10),
  API_RATE_LIMIT_MAX: parseInt(process.env.API_RATE_LIMIT_MAX || '100', 10),
};

module.exports = env;
