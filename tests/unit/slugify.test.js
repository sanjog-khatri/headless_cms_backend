'use strict';

const slugify = require('../../src/utils/slugify');

describe('slugify', () => {
  test('lowercases and hyphenates a simple title', () => {
    expect(slugify('Hello World')).toBe('hello-world');
  });

  test('strips special characters', () => {
    expect(slugify('Node.js & Express: A Guide!')).toBe('nodejs-express-a-guide');
  });

  test('collapses multiple spaces/hyphens', () => {
    expect(slugify('Too   Many    Spaces')).toBe('too-many-spaces');
  });

  test('strips accents/diacritics', () => {
    expect(slugify('Café résumé')).toBe('cafe-resume');
  });

  test('trims leading/trailing hyphens', () => {
    expect(slugify('  -Leading and trailing-  ')).toBe('leading-and-trailing');
  });

  describe('generateUniqueSlug', () => {
    test('returns base slug when no collision exists', async () => {
      const fakeDb = { query: jest.fn().mockResolvedValue({ rows: [] }) };
      const slug = await slugify.generateUniqueSlug('My Post Title', fakeDb);
      expect(slug).toBe('my-post-title');
    });

    test('appends -2 on first collision, -3 on second', async () => {
      const fakeDb = {
        query: jest
          .fn()
          .mockResolvedValueOnce({ rows: [{ id: '1' }] }) // 'my-post-title' taken
          .mockResolvedValueOnce({ rows: [{ id: '2' }] }) // 'my-post-title-2' taken
          .mockResolvedValueOnce({ rows: [] }), // 'my-post-title-3' free
      };
      const slug = await slugify.generateUniqueSlug('My Post Title', fakeDb);
      expect(slug).toBe('my-post-title-3');
      expect(fakeDb.query).toHaveBeenCalledTimes(3);
    });
  });
});
