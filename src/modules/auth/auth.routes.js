'use strict';

const express = require('express');
const controller = require('./auth.controller');
const { loginLimiter } = require('../../middleware/rateLimiter');

const router = express.Router();

// POST /api/auth/login
router.post('/login', loginLimiter, controller.login);

// POST /api/auth/refresh  (reads httpOnly refreshToken cookie)
router.post('/refresh', controller.refresh);

// POST /api/auth/logout
router.post('/logout', controller.logout);

module.exports = router;
