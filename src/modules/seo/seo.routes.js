'use strict';

const express = require('express');
const controller = require('./seo.controller');

const router = express.Router();

router.get('/sitemap.xml', controller.sitemap);
router.get('/rss.xml', controller.rss);
router.get('/og/:slug', controller.ogImage);

module.exports = router;
