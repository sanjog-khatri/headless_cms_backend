'use strict';

const { getRelatedPosts, scoreCandidate } = require('../../src/utils/relatedPosts');

const NOW = new Date('2026-06-29T00:00:00Z');

describe('scoreCandidate', () => {
  test('returns 0 when no tags are shared', () => {
    const score = scoreCandidate(['tag-a'], { id: '2', tagIds: ['tag-b'], publishedAt: NOW }, NOW);
    expect(score).toBe(0);
  });

  test('awards more score for more shared tags', () => {
    const oneShared = scoreCandidate(
      ['tag-a', 'tag-b'],
      { id: '2', tagIds: ['tag-a'], publishedAt: NOW },
      NOW
    );
    const twoShared = scoreCandidate(
      ['tag-a', 'tag-b'],
      { id: '3', tagIds: ['tag-a', 'tag-b'], publishedAt: NOW },
      NOW
    );
    expect(twoShared).toBeGreaterThan(oneShared);
  });

  test('recency bonus decays for older posts with equal tag overlap', () => {
    const recent = scoreCandidate(
      ['tag-a'],
      { id: '2', tagIds: ['tag-a'], publishedAt: NOW },
      NOW
    );
    const old = scoreCandidate(
      ['tag-a'],
      { id: '3', tagIds: ['tag-a'], publishedAt: new Date('2026-01-01T00:00:00Z') },
      NOW
    );
    expect(recent).toBeGreaterThan(old);
  });
});

describe('getRelatedPosts', () => {
  const source = { id: '1', tagIds: ['seo', 'nextjs'] };

  const candidates = [
    { id: '2', tagIds: ['seo'], publishedAt: NOW }, // 1 shared
    { id: '3', tagIds: ['seo', 'nextjs'], publishedAt: NOW }, // 2 shared
    { id: '4', tagIds: ['unrelated'], publishedAt: NOW }, // 0 shared, excluded
    { id: '1', tagIds: ['seo', 'nextjs'], publishedAt: NOW }, // self, excluded
  ];

  test('excludes the source post and unrelated posts', () => {
    const related = getRelatedPosts(source, candidates, 5, NOW);
    const ids = related.map((p) => p.id);
    expect(ids).not.toContain('1');
    expect(ids).not.toContain('4');
  });

  test('ranks posts with more shared tags first', () => {
    const related = getRelatedPosts(source, candidates, 5, NOW);
    expect(related[0].id).toBe('3');
    expect(related[1].id).toBe('2');
  });

  test('respects the limit parameter', () => {
    const related = getRelatedPosts(source, candidates, 1, NOW);
    expect(related).toHaveLength(1);
  });
});
