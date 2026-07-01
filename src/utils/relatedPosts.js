'use strict';

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const SHARED_TAG_WEIGHT = 2;
const RECENCY_HALF_LIFE_DAYS = 30; // recency bonus halves every 30 days

/**
 * Scores a candidate post's relevance to a source post:
 *   score = (sharedTags * 2) + recencyBonus
 * recencyBonus decays exponentially the older the candidate post is,
 * so two equally-tag-relevant posts favor the more recently published one.
 *
 * @param {string[]} sourceTagIds
 * @param {{ id: string, tagIds: string[], publishedAt: Date|string }} candidate
 * @param {Date} [now]
 */
function scoreCandidate(sourceTagIds, candidate, now = new Date()) {
  const sourceSet = new Set(sourceTagIds);
  const sharedTags = candidate.tagIds.filter((id) => sourceSet.has(id)).length;

  if (sharedTags === 0) return 0;

  const publishedAt = new Date(candidate.publishedAt);
  const ageDays = Math.max(0, (now.getTime() - publishedAt.getTime()) / MS_PER_DAY);
  const recencyBonus = Math.pow(0.5, ageDays / RECENCY_HALF_LIFE_DAYS);

  return sharedTags * SHARED_TAG_WEIGHT + recencyBonus;
}

/**
 * Ranks candidate posts by relevance to a source post and returns the
 * top N. Candidates sharing zero tags are excluded entirely.
 *
 * @param {{ id: string, tagIds: string[] }} sourcePost
 * @param {Array<{ id: string, tagIds: string[], publishedAt: Date|string }>} candidates
 * @param {number} limit
 */
function getRelatedPosts(sourcePost, candidates, limit = 3, now = new Date()) {
  return candidates
    .filter((c) => c.id !== sourcePost.id)
    .map((c) => ({ post: c, score: scoreCandidate(sourcePost.tagIds, c, now) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => entry.post);
}

module.exports = { getRelatedPosts, scoreCandidate };
