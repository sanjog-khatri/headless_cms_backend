'use strict';

const { query } = require('../../config/database');
const env = require('../../config/env');
const Q = require('../posts/posts.queries');

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function urlEntry(loc, lastmod, changefreq, priority) {
  return [
    '  <url>',
    `    <loc>${escapeXml(loc)}</loc>`,
    lastmod ? `    <lastmod>${new Date(lastmod).toISOString()}</lastmod>` : '',
    `    <changefreq>${changefreq}</changefreq>`,
    `    <priority>${priority.toFixed(1)}</priority>`,
    '  </url>',
  ]
    .filter(Boolean)
    .join('\n');
}

/**
 * Builds sitemap.xml from every published post, plus the homepage and
 * per-tag archive pages. Homepage gets priority 1.0, posts 0.8, tags 0.6 —
 * a standard signal to crawlers about relative importance.
 */
async function generateSitemap() {
  const { rows: posts } = await query(Q.GET_ALL_PUBLISHED_FOR_SITEMAP);
  const { rows: tags } = await query('SELECT slug FROM tags');

  const entries = [
    urlEntry(env.SITE_URL, null, 'daily', 1.0),
    ...posts.map((p) =>
      urlEntry(`${env.SITE_URL}/blog/${p.slug}`, p.updated_at || p.published_at, 'weekly', 0.8)
    ),
    ...tags.map((t) => urlEntry(`${env.SITE_URL}/tag/${t.slug}`, null, 'weekly', 0.6)),
  ];

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries,
    '</urlset>',
    '',
  ].join('\n');
}

module.exports = { generateSitemap };
