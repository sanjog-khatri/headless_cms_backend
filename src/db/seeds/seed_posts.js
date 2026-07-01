'use strict';

/**
 * Seeds a few sample tags + published posts so the frontend has something
 * to render right away. Safe to re-run (checks for existing slugs).
 * Usage: node src/db/seeds/seed_posts.js
 */

const { pool, closePool } = require('../../config/database');
const slugify = require('../../utils/slugify');
const { calculateReadingTime } = require('../../utils/readingTime');
const { extractTOC } = require('../../utils/tableOfContents');
const { extractExcerpt } = require('../../utils/excerptExtractor');

const SAMPLE_TAGS = [
  { name: 'SEO', color_hex: '#10b981' },
  { name: 'Next.js', color_hex: '#000000' },
  { name: 'Engineering', color_hex: '#6366f1' },
];

const SAMPLE_POSTS = [
  {
    title: 'Why Core Web Vitals Still Decide Your Rankings',
    content:
      '# Why Core Web Vitals Still Decide Your Rankings\n\nSpeed is a ranking signal.\n\n## LCP, CLS, and INP\n\nThese three metrics matter most.\n\n## How we hit a 100 Lighthouse score\n\nStatic generation plus careful image handling.',
    tags: ['SEO', 'Next.js'],
  },
  {
    title: 'Building a Headless CMS on a $0 Budget',
    content:
      '# Building a Headless CMS on a $0 Budget\n\nFree tiers can take you further than you think.\n\n## The stack\n\nSupabase, Railway, and Next.js.\n\n## Tradeoffs\n\nWhat you give up at zero cost.',
    tags: ['Engineering'],
  },
];

async function getAdminId() {
  const { rows } = await pool.query("SELECT id FROM users WHERE role = 'admin' LIMIT 1");
  if (rows.length === 0) {
    throw new Error('No admin user found. Run seed_users.js first.');
  }
  return rows[0].id;
}

async function upsertTag(tag) {
  const slug = slugify(tag.name);
  const existing = await pool.query('SELECT id FROM tags WHERE slug = $1', [slug]);
  if (existing.rowCount > 0) return existing.rows[0].id;

  const { rows } = await pool.query(
    `INSERT INTO tags (name, slug, color_hex) VALUES ($1, $2, $3) RETURNING id`,
    [tag.name, slug, tag.color_hex]
  );
  return rows[0].id;
}

async function seedPosts() {
  const authorId = await getAdminId();
  const tagIdByName = {};

  for (const tag of SAMPLE_TAGS) {
    tagIdByName[tag.name] = await upsertTag(tag);
  }

  for (const post of SAMPLE_POSTS) {
    const slug = slugify(post.title);
    const existing = await pool.query('SELECT id FROM posts WHERE slug = $1', [slug]);
    if (existing.rowCount > 0) {
      console.log(`[seed:posts] "${post.title}" already exists, skipping.`);
      continue;
    }

    const reading = calculateReadingTime(post.content);
    const toc = extractTOC(post.content);
    const excerpt = extractExcerpt(post.content);

    const { rows } = await pool.query(
      `INSERT INTO posts
        (title, slug, content, excerpt, author_id, status,
         reading_time_minutes, toc_json, meta_title, meta_description, published_at)
       VALUES ($1, $2, $3, $4, $5, 'published', $6, $7, $8, $9, now())
       RETURNING id`,
      [
        post.title,
        slug,
        post.content,
        excerpt,
        authorId,
        reading.minutes,
        JSON.stringify(toc),
        post.title.slice(0, 70),
        excerpt.slice(0, 160),
      ]
    );

    const postId = rows[0].id;

    for (const tagName of post.tags) {
      await pool.query(
        'INSERT INTO post_tags (post_id, tag_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
        [postId, tagIdByName[tagName]]
      );
    }

    console.log(`[seed:posts] created "${post.title}" (${slug})`);
  }
}

if (require.main === module) {
  seedPosts()
    .then(() => closePool())
    .catch((err) => {
      console.error(err);
      process.exitCode = 1;
      return closePool();
    });
}

module.exports = { seedPosts };
