'use strict';

const app = require('./app');
const env = require('./config/env');
const { closePool } = require('./config/database');

const server = app.listen(env.PORT, () => {
  console.log(`[server] listening on port ${env.PORT} (${env.NODE_ENV})`);
});

/**
 * Graceful shutdown: required on Railway/Render free tier, which sends
 * SIGTERM on every redeploy/scale-down. Without this, in-flight requests
 * and DB connections are dropped abruptly instead of draining cleanly.
 */
async function shutdown(signal) {
  console.log(`[server] received ${signal}, shutting down gracefully...`);

  server.close(async (err) => {
    if (err) {
      console.error('[server] error while closing HTTP server', err);
      process.exitCode = 1;
    }

    try {
      await closePool();
      console.log('[server] DB pool closed. Bye.');
    } catch (closeErr) {
      console.error('[server] error closing DB pool', closeErr);
      process.exitCode = 1;
    }

    process.exit();
  });

  // Failsafe: force-exit if something hangs (e.g. a stuck connection).
  setTimeout(() => {
    console.error('[server] forced shutdown after timeout');
    process.exit(1);
  }, 10000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

module.exports = server;
