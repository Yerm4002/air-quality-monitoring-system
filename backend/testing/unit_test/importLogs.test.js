const request = require('supertest');
const express = require('express');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'test-secret';

jest.mock('../../src/db', () => ({
  from: jest.fn(() => ({
    select: jest.fn().mockReturnThis(),
    order: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    then: jest.fn((resolve) => resolve({ data: [], error: null }))
  }))
}));

const importLogsRouter = require('../../src/routes/importLogs');

const app = express();
app.use(express.json());
app.use('/api/import-logs', importLogsRouter);

function makeToken(role) {
  return `Bearer ${jwt.sign({ id: 1, role }, 'test-secret')}`;
}

describe('GET /api/import-logs - authentication', () => {
  test('returns 401 without token', async () => {
    const res = await request(app).get('/api/import-logs');
    expect(res.status).toBe(401);
  });
});

describe('GET /api/import-logs - role authorization', () => {
  test('returns 403 for verifier role', async () => {
    const res = await request(app)
      .get('/api/import-logs')
      .set('Authorization', makeToken('verifier'));
    expect(res.status).toBe(403);
  });

  test('returns 403 for station_manager role', async () => {
    const res = await request(app)
      .get('/api/import-logs')
      .set('Authorization', makeToken('station_manager'));
    expect(res.status).toBe(403);
  });
});
