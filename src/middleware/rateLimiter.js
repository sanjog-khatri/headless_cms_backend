'use strict';

const rateLimit = require('express-rate-limit');
const env = require('../config/env');

/**
 * Strict limiter for the login route to slow down brute-force attempts.
 * In-memory store — zero cost, no Redis needed. Fine for a single-instance
 * free-tier deploy; swap for a Redis store if you ever scale horizontally.
 */
const loginLimiter = rateLimit({
  windowMs: env.LOGIN_RATE_LIMIT_WINDOW_MS,
  max: env.LOGIN_RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many login attempts. Please try again later.' },
});

/**
 * General API limiter applied to every request.
 */
const apiLimiter = rateLimit({
  windowMs: env.API_RATE_LIMIT_WINDOW_MS,
  max: env.API_RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please slow down.' },
});

module.exports = { loginLimiter, apiLimiter };
