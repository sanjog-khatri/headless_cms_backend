'use strict';

const { generateSitemap } = require('./sitemap.service');
const { generateRss } = require('./rss.service');
const { getOrGenerateOgImage } = require('./og.service');

async function sitemap(req, res, next) {
  try {
    const xml = await generateSitemap();
    res.set('Content-Type', 'application/xml; charset=utf-8');
    return res.send(xml);
  } catch (err) {
    return next(err);
  }
}

async function rss(req, res, next) {
  try {
    const xml = await generateRss();
    res.set('Content-Type', 'application/rss+xml; charset=utf-8');
    return res.send(xml);
  } catch (err) {
    return next(err);
  }
}

async function ogImage(req, res, next) {
  try {
    const buffer = await getOrGenerateOgImage(req.params.slug);
    res.set('Content-Type', 'image/png');
    res.set('Cache-Control', 'public, max-age=86400, immutable');
    return res.send(buffer);
  } catch (err) {
    return next(err);
  }
}

module.exports = { sitemap, rss, ogImage };
