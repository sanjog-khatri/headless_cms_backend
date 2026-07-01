# Headless Blog/CMS Backend

A 100%-free-tier-friendly Node.js + Express + PostgreSQL API for a headless
blog/CMS, built with a heavy focus on content SEO: auto reading time, table
of contents, related posts, OG image generation, RSS feed, and an
auto-generated sitemap.

## Zero-cost stack

| Layer | Choice | Why free |
|---|---|---|
| Runtime | Node.js + Express | Open source |
| Database | PostgreSQL on Supabase free tier | 500MB free forever |
| Auth | Self-managed JWT | No third-party cost |
| Image storage | Supabase Storage | 1GB free |
| OG image gen | `sharp` (SVG → PNG) | Open source, no headless Chrome |
| Hosting | Railway or Render | Free hobby tier |
| RSS / Sitemap | Generated on request / at deploy | Static, no extra service |

## Getting started

```bash
npm install
cp .env.example .env   # fill in your real Supabase/Postgres/JWT values
npm run migrate         # creates all tables
npm run seed             # creates an admin user + sample posts
npm run dev
```

Default seeded admin login (override via `SEED_ADMIN_EMAIL` /
`SEED_ADMIN_PASSWORD` env vars before seeding):

```
email:    admin@example.com
password: ChangeMe123!
```

**Change this password immediately in any real deployment.**

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start with nodemon (auto-restart) |
| `npm start` | Start in production mode |
| `npm run migrate` | Apply pending SQL migrations |
| `npm run seed` | Seed an admin user + sample posts |
| `npm run sitemap` | Regenerate sitemap.xml (optionally to a frontend `/public` path) |
| `npm run reindex` | Rebuild the Postgres full-text-search vectors |
| `npm test` | Run all unit + integration tests (DB is mocked, no live Postgres needed) |

## API overview

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| POST | `/api/auth/login` | — | Email/password → access token + refresh cookie |
| POST | `/api/auth/refresh` | Cookie | Rotate refresh token |
| POST | `/api/auth/logout` | — | Clear refresh cookie |
| GET | `/api/posts` | — | Paginated published posts (cursor-based, supports `?tag=` and `?search=`) |
| GET | `/api/posts/:slug` | — | Single post + related posts + TOC |
| POST | `/api/posts` | Editor/Admin | Create draft |
| PATCH | `/api/posts/:id` | Editor/Admin | Update post |
| PATCH | `/api/posts/:id/publish` | Editor/Admin | Publish |
| PATCH | `/api/posts/:id/unpublish` | Editor/Admin | Revert to draft |
| DELETE | `/api/posts/:id` | Admin | Hard delete |
| GET | `/api/tags` | — | All tags with post counts |
| POST | `/api/tags` | Editor/Admin | Create tag |
| DELETE | `/api/tags/:id` | Editor/Admin | Delete tag |
| POST | `/api/media/upload` | Editor/Admin | Upload image → Supabase Storage |
| DELETE | `/api/media/:id` | Editor/Admin | Delete uploaded file |
| GET | `/api/seo/sitemap.xml` | — | Auto-generated sitemap |
| GET | `/api/seo/rss.xml` | — | RSS 2.0 feed |
| GET | `/api/seo/og/:slug` | — | OG image PNG for a post (cached on disk) |
| GET | `/api/users/me` | Any logged-in user | Current profile |
| PATCH | `/api/users/me` | Any logged-in user | Update name/avatar/password |

## SEO design notes

- **Reading time**: strips MDX/Markdown syntax, counts words, divides by
  238 WPM (`src/utils/readingTime.js`).
- **Table of contents**: parses ATX headings (`#`, `##`, `###`) into a
  nested JSON array with slugified, collision-safe anchors, stored as
  `toc_json` on the post row so the frontend never re-parses MDX
  (`src/utils/tableOfContents.js`).
- **Related posts**: ranked by shared-tag count with an exponential
  recency bonus so fresher posts edge out older ones at equal relevance
  (`src/utils/relatedPosts.js`, and the SQL version in
  `posts.queries.js#GET_RELATED`).
- **Full-text search**: native Postgres `tsvector`/`GIN index`, kept
  current automatically by a DB trigger — no Elasticsearch needed.
- **OG images**: built as SVG (gradient + title + site name) and
  rasterized with `sharp`, cached to disk per slug — no headless
  Chrome/Puppeteer, so it stays free-tier friendly.
- **Sitemap & RSS**: generated on request from the `posts` table;
  `scripts/generate-sitemap.js` can also write `sitemap.xml` straight
  into a Next.js `public/` directory as a post-deploy hook.

## Project layout

```
src/
  config/      DB pool, env validation, CORS whitelist
  db/          SQL migrations, seed scripts, migration runner
  middleware/  auth, role guard, rate limiting, error handling, logging
  modules/     auth, posts, tags, media, seo, users (routes/controller/service per module)
  utils/       slugify, reading time, TOC, related posts, excerpt, pagination
tests/
  unit/        pure-function tests (slugify, reading time, related posts scoring)
  integration/ HTTP-level tests against the Express app (DB calls mocked)
scripts/       CLI hooks for sitemap regen + search reindex
```
