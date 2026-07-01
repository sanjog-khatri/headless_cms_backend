'use strict';

const { calculateReadingTime, stripMarkdown } = require('../../src/utils/readingTime');

describe('stripMarkdown', () => {
  test('removes headings, bold, and code fences', () => {
    const input = '# Title\n\nSome **bold** text and a `code` snippet.\n\n```js\nconst x = 1;\n```';
    const result = stripMarkdown(input);
    expect(result).not.toMatch(/[#`*]/);
    expect(result).toContain('Some bold text and a snippet');
  });

  test('replaces links with their visible text', () => {
    const input = 'Check out [our docs](https://example.com) for more.';
    expect(stripMarkdown(input)).toBe('Check out our docs for more.');
  });
});

describe('calculateReadingTime', () => {
  test('returns 1 minute minimum for very short content', () => {
    const result = calculateReadingTime('Just a few words here.');
    expect(result.minutes).toBe(1);
    expect(result.text).toBe('1 min read');
  });

  test('scales minutes with word count at ~238 wpm', () => {
    const words = new Array(238 * 5).fill('word').join(' '); // ~5 minutes of words
    const result = calculateReadingTime(words);
    expect(result.minutes).toBe(5);
    expect(result.words).toBe(238 * 5);
  });

  test('rounds up partial minutes', () => {
    const words = new Array(239).fill('word').join(' '); // just over 1 minute
    const result = calculateReadingTime(words);
    expect(result.minutes).toBe(2);
  });
});
