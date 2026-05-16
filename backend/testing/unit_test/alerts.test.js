const request = require('supertest');
const express = require('express');

jest.mock('../../src/db', () => ({
  from: jest.fn(() => ({
    select: jest.fn().mockReturnThis(),
    update: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    order: jest.fn().mockReturnThis(),
    single: jest.fn().mockResolvedValue({ data: null, error: null }),
    then: jest.fn().mockResolvedValue({ data: [], error: null })
  }))
}));

const alertsRouter = require('../../src/routes/alerts');

const app = express();
app.use(express.json());
app.use('/api/alerts', alertsRouter);

describe('GET /api/alerts - authentication', () => {
  test('returns 401 without token', async () => {
    const res = await request(app).get('/api/alerts');
    expect(res.status).toBe(401);
  });
});

describe('GET /api/alerts/unresolved - authentication', () => {
  test('returns 401 without token', async () => {
    const res = await request(app).get('/api/alerts/unresolved');
    expect(res.status).toBe(401);
  });
});

describe('PUT /api/alerts/:id/resolve - authentication', () => {
  test('returns 401 without token', async () => {
    const res = await request(app).put('/api/alerts/1/resolve');
    expect(res.status).toBe(401);
  });
});
