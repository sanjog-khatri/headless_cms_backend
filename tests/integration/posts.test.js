'use strict';

const request = require('supertest');
const jwt = require('jsonwebtoken');

jest.mock('../../src/config/database', () => ({
  query: jest.fn(),
  pool: { query: jest.fn(), connect: jest.fn() },
  getClient: jest.fn(),
  withTransaction: jest.fn(),
  closePool: jest.fn(),
}));

const { query, withTransaction } = require('../../src/config/database');
const app = require('../../src/app');
const env = require('../../src/config/env');

function makeToken(overrides = {}) {
  return jwt.sign(
    { sub: 'user-1', role: 'editor', email: 'editor@example.com', ...overrides },
    env.JWT_SECRET,
    { expiresIn: '15m' }
  );
}

beforeEach(() => {
  query.mockReset();
  withTransaction.mockReset();
});

describe('GET /api/posts', () => {
  test('returns a paginated list of published posts', async () => {
    query.mockResolvedValueOnce({
      rows: [
        {
          id: 'post-1',
          title: 'Hello World',
          slug: 'hello-world',
          excerpt: 'An intro post',
          published_at: new Date().toISOString(),
        },
      ],
    });

    const res = await request(app).get('/api/posts');

    expect(res.status).toBe(200);
    expect(res.body.posts).toHaveLength(1);
    expect(res.body.posts[0].slug).toBe('hello-world');
  });

  test('rejects an invalid limit query param', async () => {
    const res = await request(app).get('/api/posts?limit=999');
    expect(res.status).toBe(400);
  });
});

describe('GET /api/posts/:slug', () => {
  test('returns 404 when the post does not exist', async () => {
    query.mockResolvedValueOnce({ rows: [] }); // GET_POST_BY_SLUG -> no match

    const res = await request(app).get('/api/posts/does-not-exist');
    expect(res.status).toBe(404);
  });
});

describe('POST /api/posts', () => {
  test('returns 401 without an Authorization header', async () => {
    const res = await request(app).post('/api/posts').send({ title: 'x', content: 'y' });
    expect(res.status).toBe(401);
  });

  test('returns 400 when title/content fail validation', async () => {
    const res = await request(app)
      .post('/api/posts')
      .set('Authorization', `Bearer ${makeToken()}`)
      .send({ title: 'ab', content: '' }); // title too short, content empty

    expect(res.status).toBe(400);
  });

  test('creates a draft post for an authenticated editor', async () => {
    const fakeClient = {
      query: jest
        .fn()
        // generateUniqueSlug: no collision
        .mockResolvedValueOnce({ rows: [] })
        // INSERT_POST
        .mockResolvedValueOnce({
          rows: [{ id: 'post-1', title: 'My New Post', slug: 'my-new-post', status: 'draft' }],
        }),
    };
    withTransaction.mockImplementationOnce((callback) => callback(fakeClient));

    const res = await request(app)
      .post('/api/posts')
      .set('Authorization', `Bearer ${makeToken()}`)
      .send({ title: 'My New Post', content: '# Heading\n\nSome content here.' });

    expect(res.status).toBe(201);
    expect(res.body.slug).toBe('my-new-post');
  });

  test('returns 403 when the authenticated user has no role', async () => {
    const res = await request(app)
      .post('/api/posts')
      .set('Authorization', `Bearer ${makeToken({ role: 'subscriber' })}`)
      .send({ title: 'My New Post', content: 'content' });

    expect(res.status).toBe(403);
  });
});
