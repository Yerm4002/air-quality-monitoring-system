const request = require('supertest');
const express = require('express');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'test-secret';

jest.mock('../../src/db', () => ({
  from: jest.fn(() => ({
    select: jest.fn().mockReturnThis(),
    delete: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    order: jest.fn().mockReturnThis(),
    single: jest.fn().mockResolvedValue({ data: { id: 1, name: 'Test', email: 'test@test.com', role: 'admin' }, error: null }),
    then: jest.fn((resolve) => resolve({ data: [], error: null }))
  }))
}));

const usersRouter = require('../../src/routes/users');

const app = express();
app.use(express.json());
app.use('/api/users', usersRouter);

function makeToken(role) {
  return `Bearer ${jwt.sign({ id: 1, role }, 'test-secret')}`;
}

describe('GET /api/users - authentication', () => {
  test('returns 401 without token', async () => {
    const res = await request(app).get('/api/users');
    expect(res.status).toBe(401);
  });
});

describe('GET /api/users - role authorization', () => {
  test('returns 403 for verifier role', async () => {
    const res = await request(app)
      .get('/api/users')
      .set('Authorization', makeToken('verifier'));
    expect(res.status).toBe(403);
  });

  test('returns 403 for data_admin role', async () => {
    const res = await request(app)
      .get('/api/users')
      .set('Authorization', makeToken('data_admin'));
    expect(res.status).toBe(403);
  });
});

describe('GET /api/users/:id - authentication', () => {
  test('returns 401 without token', async () => {
    const res = await request(app).get('/api/users/1');
    expect(res.status).toBe(401);
  });
});

describe('GET /api/users/:id - role authorization', () => {
  test('returns 403 for verifier role', async () => {
    const res = await request(app)
      .get('/api/users/1')
      .set('Authorization', makeToken('verifier'));
    expect(res.status).toBe(403);
  });

  test('returns 403 for data_admin role', async () => {
    const res = await request(app)
      .get('/api/users/1')
      .set('Authorization', makeToken('data_admin'));
    expect(res.status).toBe(403);
  });
});

describe('DELETE /api/users/:id - authentication', () => {
  test('returns 401 without token', async () => {
    const res = await request(app).delete('/api/users/1');
    expect(res.status).toBe(401);
  });
});

describe('DELETE /api/users/:id - role authorization', () => {
  test('returns 403 for verifier role', async () => {
    const res = await request(app)
      .delete('/api/users/1')
      .set('Authorization', makeToken('verifier'));
    expect(res.status).toBe(403);
  });

  test('returns 403 for data_admin role', async () => {
    const res = await request(app)
      .delete('/api/users/1')
      .set('Authorization', makeToken('data_admin'));
    expect(res.status).toBe(403);
  });
});
