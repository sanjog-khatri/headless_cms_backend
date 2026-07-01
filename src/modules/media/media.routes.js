'use strict';

const express = require('express');
const multer = require('multer');
const controller = require('./media.controller');
const auth = require('../../middleware/auth');
const { editorOrAdmin } = require('../../middleware/adminOnly');

// memoryStorage: we forward the buffer straight to Supabase Storage,
// never touching the free-tier server's disk.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

const router = express.Router();

router.post('/upload', auth, editorOrAdmin, upload.single('file'), controller.upload);
router.delete('/:id', auth, editorOrAdmin, controller.destroy);

module.exports = router;
