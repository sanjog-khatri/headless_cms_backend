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

/** Wraps full post content in CDATA so raw HTML renders correctly in feed readers. */
function cdata(html) {
  return `<![CDATA[${html.replace(/]]>/g, ']]]]><![CDATA[>')}]]>`;
}

function itemEntry(post) {
  const link = `${env.SITE_URL}/blog/${post.slug}`;
  return [
    '  <item>',
    `    <title>${escapeXml(post.title)}</title>`,
    `    <link>${link}</link>`,
    `    <guid isPermaLink="true">${link}</guid>`,
    `    <description>${escapeXml(post.excerpt || '')}</description>`,
    `    <content:encoded>${cdata(post.content)}</content:encoded>`,
    `    <pubDate>${new Date(post.published_at).toUTCString()}</pubDate>`,
    `    <author>${escapeXml(post.author_name)}</author>`,
    '  </item>',
  ].join('\n');
}

/**
 * Generates an RSS 2.0 feed for the most recently published posts.
 * Uses the content:encoded namespace so full HTML/MDX-rendered content
 * can be embedded per item, not just an excerpt.
 */
async function generateRss(limit = 20) {
  const { rows: posts } = await query(Q.GET_ALL_PUBLISHED_FOR_RSS, [limit]);

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/">',
    '  <channel>',
    `    <title>${escapeXml(env.SITE_NAME)}</title>`,
    `    <link>${env.SITE_URL}</link>`,
    `    <description>${escapeXml(env.SITE_NAME)} — latest posts</description>`,
    '    <language>en-us</language>',
    ...posts.map(itemEntry),
    '  </channel>',
    '</rss>',
    '',
  ].join('\n');
}

module.exports = { generateRss };
