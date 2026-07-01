'use strict';

const env = require('./env');

/**
 * Whitelists only the configured Next.js frontend origin and allows
 * credentials so the httpOnly refresh-token cookie can be sent/received.
 */
const corsOptions = {
  origin(origin, callback) {
    // Allow non-browser tools (curl, server-to-server) with no Origin header.
    if (!origin) return callback(null, true);

    const allowed = [env.FRONTEND_URL];
    if (allowed.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error(`CORS: origin "${origin}" not allowed`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  maxAge: 86400,
};

module.exports = corsOptions;
