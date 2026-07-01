'use strict';

const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { query } = require('../../config/database');
const env = require('../../config/env');

const WIDTH = 1200;
const HEIGHT = 630;

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Word-wraps a title into lines that roughly fit the card width, since
 * SVG <text> has no native wrapping.
 */
function wrapText(text, maxCharsPerLine = 32) {
  const words = text.split(' ');
  const lines = [];
  let current = '';

  for (const word of words) {
    if ((current + ' ' + word).trim().length > maxCharsPerLine) {
      lines.push(current.trim());
      current = word;
    } else {
      current = `${current} ${word}`;
    }
  }
  if (current.trim()) lines.push(current.trim());
  return lines.slice(0, 4); // cap at 4 lines so it never overflows the card
}

/**
 * Builds the OG card as SVG (gradient background + site name + wrapped
 * title), then rasterizes it to PNG with sharp. Pure Node.js — no
 * headless Chrome / Puppeteer needed, so it stays free-tier friendly.
 */
function buildSvg(title, siteName) {
  const lines = wrapText(title);
  const lineHeight = 70;
  const startY = HEIGHT / 2 - ((lines.length - 1) * lineHeight) / 2;

  const textLines = lines
    .map(
      (line, i) =>
        `<text x="80" y="${startY + i * lineHeight}" font-size="56" font-weight="700" fill="#ffffff" font-family="Helvetica, Arial, sans-serif">${escapeXml(
          line
        )}</text>`
    )
    .join('\n');

  return `
    <svg width="${WIDTH}" height="${HEIGHT}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#4338ca" />
          <stop offset="100%" stop-color="#0ea5e9" />
        </linearGradient>
      </defs>
      <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#bg)" />
      ${textLines}
      <text x="80" y="${HEIGHT - 60}" font-size="28" fill="#e0e7ff" font-family="Helvetica, Arial, sans-serif">${escapeXml(
        siteName
      )}</text>
    </svg>
  `;
}

function cachePathFor(slug) {
  return path.join(env.OG_IMAGE_CACHE_DIR, `${slug}.png`);
}

/**
 * Returns a PNG buffer for the post's OG image, generating it on first
 * request and caching it to disk by slug. Only regenerated when the post
 * is updated (callers should delete the cache file on post update).
 */
async function getOrGenerateOgImage(slug) {
  const cachePath = cachePathFor(slug);

  if (fs.existsSync(cachePath)) {
    return fs.readFileSync(cachePath);
  }

  const { rows } = await query('SELECT title FROM posts WHERE slug = $1', [slug]);
  if (rows.length === 0) {
    const err = new Error('Post not found');
    err.status = 404;
    throw err;
  }

  const svg = buildSvg(rows[0].title, env.SITE_NAME);
  const buffer = await sharp(Buffer.from(svg)).png().toBuffer();

  fs.mkdirSync(env.OG_IMAGE_CACHE_DIR, { recursive: true });
  fs.writeFileSync(cachePath, buffer);

  return buffer;
}

/** Call this from posts.service whenever a post's title changes. */
function invalidateOgImageCache(slug) {
  const cachePath = cachePathFor(slug);
  if (fs.existsSync(cachePath)) fs.unlinkSync(cachePath);
}

module.exports = { getOrGenerateOgImage, invalidateOgImageCache, buildSvg };
