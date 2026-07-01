'use strict';

const request = require('supertest');
const bcrypt = require('bcryptjs');

// Mock the DB layer so these tests don't need a live Postgres connection.
// auth.service.js calls config/database's `query` directly.
jest.mock('../../src/config/database', () => ({
  query: jest.fn(),
  pool: { query: jest.fn(), connect: jest.fn() },
  getClient: jest.fn(),
  withTransaction: jest.fn(),
  closePool: jest.fn(),
}));

const { query } = require('../../src/config/database');
const app = require('../../src/app');

const TEST_PASSWORD = 'CorrectPassword123';
let passwordHash;

beforeAll(async () => {
  passwordHash = await bcrypt.hash(TEST_PASSWORD, 4); // low cost factor, faster tests
});

beforeEach(() => {
  query.mockReset();
});

describe('POST /api/auth/login', () => {
  test('returns 401 for unknown email', async () => {
    query.mockResolvedValueOnce({ rows: [] }); // findUserByEmail -> not found

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: TEST_PASSWORD });

    expect(res.status).toBe(401);
    expect(res.body.error).toMatch(/invalid email or password/i);
  });

  test('returns 401 for wrong password', async () => {
    query.mockResolvedValueOnce({
      rows: [
        {
          id: 'user-1',
          email: 'admin@example.com',
          password_hash: passwordHash,
          name: 'Admin',
          role: 'admin',
        },
      ],
    });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@example.com', password: 'WrongPassword' });

    expect(res.status).toBe(401);
  });

  test('returns access token + user and sets refresh cookie on success', async () => {
    query.mockResolvedValueOnce({
      rows: [
        {
          id: 'user-1',
          email: 'admin@example.com',
          password_hash: passwordHash,
          name: 'Admin',
          role: 'admin',
        },
      ],
    });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@example.com', password: TEST_PASSWORD });

    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeDefined();
    expect(res.body.user).toMatchObject({ email: 'admin@example.com', role: 'admin' });
    expect(res.headers['set-cookie']?.[0]).toMatch(/refreshToken=/);
  });

  test('returns 400 for malformed payload', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'not-an-email' });
    expect(res.status).toBe(400);
  });
});

describe('POST /api/auth/refresh', () => {
  test('returns 401 when no refresh cookie present', async () => {
    const res = await request(app).post('/api/auth/refresh');
    expect(res.status).toBe(401);
  });
});

describe('POST /api/auth/logout', () => {
  test('clears the cookie and returns 204', async () => {
    const res = await request(app).post('/api/auth/logout');
    expect(res.status).toBe(204);
  });
});
