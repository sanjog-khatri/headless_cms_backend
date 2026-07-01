'use strict';

const AVERAGE_WPM = 238;

/**
 * Strips MDX/Markdown syntax down to plain text so word counts aren't
 * inflated by `#`, `**`, code fences, links, etc.
 */
function stripMarkdown(source) {
  return String(source)
    .replace(/```[\s\S]*?```/g, '') // fenced code blocks
    .replace(/`[^`]*`/g, '') // inline code
    .replace(/!\[.*?\]\(.*?\)/g, '') // images
    .replace(/\[(.*?)\]\(.*?\)/g, '$1') // links -> keep link text
    .replace(/<\/?[^>]+(>|$)/g, '') // HTML/JSX tags
    .replace(/[#>*_~-]/g, '') // markdown symbols
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * @param {string} content - raw MDX/markdown
 * @returns {{ minutes: number, text: string, words: number }}
 */
function calculateReadingTime(content) {
  const plain = stripMarkdown(content);
  const words = plain.length === 0 ? 0 : plain.split(' ').filter(Boolean).length;
  const minutes = Math.max(1, Math.ceil(words / AVERAGE_WPM));

  return {
    minutes,
    text: `${minutes} min read`,
    words,
  };
}

module.exports = { calculateReadingTime, stripMarkdown, AVERAGE_WPM };
