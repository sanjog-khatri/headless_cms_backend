'use strict';

const express = require('express');
const controller = require('./users.controller');
const auth = require('../../middleware/auth');

const router = express.Router();

router.get('/me', auth, controller.me); // GET /api/users/me
router.patch('/me', auth, controller.updateMe); // PATCH /api/users/me

module.exports = router;
