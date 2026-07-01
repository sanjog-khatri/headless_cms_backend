'use strict';

const express = require('express');
const controller = require('./tags.controller');
const auth = require('../../middleware/auth');
const { editorOrAdmin } = require('../../middleware/adminOnly');

const router = express.Router();

router.get('/', controller.index); // GET /api/tags
router.post('/', auth, editorOrAdmin, controller.create); // POST /api/tags
router.delete('/:id', auth, editorOrAdmin, controller.destroy); // DELETE /api/tags/:id

module.exports = router;
