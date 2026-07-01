'use strict';

const morgan = require('morgan');
const env = require('../config/env');

/**
 * Concise dev-friendly logs locally, combined/Apache-style logs in
 * production (better for ingestion by Railway/Render log viewers).
 */
const requestLogger = morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev', {
  skip: (req) => req.path === '/health', // don't spam logs with health checks
});

module.exports = requestLogger;
