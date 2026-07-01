'use strict';

const env = require('../config/env');

/** Maps known Postgres error codes to clean HTTP responses. */
const PG_ERROR_MAP = {
  '23505': { status: 409, message: 'A record with that value already exists.' }, // unique_violation
  '23503': { status: 409, message: 'Referenced record does not exist.' }, // foreign_key_violation
  '23502': { status: 400, message: 'A required field is missing.' }, // not_null_violation
  '22P02': { status: 400, message: 'Invalid input syntax.' }, // invalid_text_representation
};

/**
 * Global error boundary. Must be registered LAST in app.js, after all routes.
 * Never leaks stack traces in production.
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  // Joi validation errors
  if (err.isJoi) {
    return res.status(400).json({
      error: 'Validation failed',
      details: err.details?.map((d) => d.message) || [err.message],
    });
  }

  // Known Postgres errors
  if (err.code && PG_ERROR_MAP[err.code]) {
    const mapped = PG_ERROR_MAP[err.code];
    return res.status(mapped.status).json({ error: mapped.message });
  }

  // Explicit application errors (thrown with .status set)
  const status = err.status || err.statusCode || 500;

  if (status >= 500) {
    console.error('[error]', err);
  }

  const body = { error: err.publicMessage || err.message || 'Internal server error' };

  if (env.NODE_ENV === 'development' && status >= 500) {
    body.stack = err.stack;
  }

  return res.status(status).json(body);
}

module.exports = errorHandler;
