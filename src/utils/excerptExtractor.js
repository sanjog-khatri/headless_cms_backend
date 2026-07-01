'use strict';

const { stripMarkdown } = require('./readingTime');

const DEFAULT_LENGTH = 160;

/**
 * Strips markdown/headings and returns the first N characters of plain
 * text, cut at a word boundary, for use as an excerpt / meta description.
 */
function extractExcerpt(content, length = DEFAULT_LENGTH) {
  const plain = stripMarkdown(content);
  if (plain.length <= length) return plain;

  const truncated = plain.slice(0, length);
  const lastSpace = truncated.lastIndexOf(' ');
  const safe = lastSpace > 0 ? truncated.slice(0, lastSpace) : truncated;

  return `${safe.trim()}…`;
}

module.exports = { extractExcerpt, DEFAULT_LENGTH };
