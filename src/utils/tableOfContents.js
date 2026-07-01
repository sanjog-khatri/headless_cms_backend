'use strict';

const slugify = require('./slugify');

/**
 * Parses MDX/Markdown source for ATX-style headings (#, ##, ###) and
 * returns a flat array with a `level` so the frontend can build a nested
 * sidebar TOC. Anchors are slugified heading text, with collision suffixes
 * (-2, -3...) so duplicate headings still get unique anchors.
 *
 * @param {string} source
 * @returns {{ level: number, text: string, anchor: string }[]}
 */
function extractTOC(source) {
  const lines = String(source).split('\n');
  const headingRegex = /^(#{1,6})\s+(.+?)\s*$/;
  const seenAnchors = new Map();
  const toc = [];

  for (const line of lines) {
    // Skip headings inside fenced code blocks is handled by callers pre-stripping
    // fences if needed; here we keep it simple and only match clear ATX headings.
    const match = line.match(headingRegex);
    if (!match) continue;

    const level = match[1].length;
    const text = match[2].replace(/[*_`]/g, '').trim();
    let anchor = slugify(text) || 'section';

    if (seenAnchors.has(anchor)) {
      const count = seenAnchors.get(anchor) + 1;
      seenAnchors.set(anchor, count);
      anchor = `${anchor}-${count}`;
    } else {
      seenAnchors.set(anchor, 1);
    }

    toc.push({ level, text, anchor });
  }

  return toc;
}

module.exports = { extractTOC };
