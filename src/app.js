'use strict';

const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');

const corsOptions = require('./config/cors');
const requestLogger = require('./middleware/requestLogger');
const { apiLimiter } = require('./middleware/rateLimiter');
const errorHandler = require('./middleware/errorHandler');

const authRoutes = require('./modules/auth/auth.routes');
const postsRoutes = require('./modules/posts/posts.routes');
const tagsRoutes = require('./modules/tags/tags.routes');
const mediaRoutes = require('./modules/media/media.routes');
const seoRoutes = require('./modules/seo/seo.routes');
const usersRoutes = require('./modules/users/users.routes');

const app = express();

// Trust proxy is required on Railway/Render so req.ip and rate limiting see
// the real client IP rather than the platform's internal proxy IP.
app.set('trust proxy', 1);

// --- Middleware (order matters) ---
app.use(requestLogger);
app.use(cors(corsOptions));
app.use(express.json({ limit: '2mb' }));
app.use(cookieParser());
app.use(apiLimiter);

// --- Health check (excluded from request logging, see requestLogger.js) ---
app.get('/health', (req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

// --- Routes ---
app.use('/api/auth', authRoutes);
app.use('/api/posts', postsRoutes);
app.use('/api/tags', tagsRoutes);
app.use('/api/media', mediaRoutes);
app.use('/api/seo', seoRoutes);
app.use('/api/users', usersRoutes);

// --- 404 ---
app.use((req, res) => {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
});

// --- Global error boundary (must be last) ---
app.use(errorHandler);

module.exports = app;
