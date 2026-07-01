'use strict';

const express = require('express');
const controller = require('./posts.controller');
const auth = require('../../middleware/auth');
const adminOnly = require('../../middleware/adminOnly');
const { editorOrAdmin } = require('../../middleware/adminOnly');

const router = express.Router();

// Public
router.get('/', controller.index); // GET /api/posts  -> paginated published posts
router.get('/:slug', controller.show); // GET /api/posts/:slug -> single post + related + TOC

// Editor/Admin
router.post('/', auth, editorOrAdmin, controller.create); // create draft
router.patch('/:id', auth, editorOrAdmin, controller.update); // update post
router.patch('/:id/publish', auth, editorOrAdmin, controller.publish); // set published
router.patch('/:id/unpublish', auth, editorOrAdmin, controller.unpublish);

// Admin only
router.delete('/:id', auth, adminOnly, controller.destroy); // hard delete

module.exports = router;
