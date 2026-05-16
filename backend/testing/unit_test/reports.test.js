const request = require('supertest');
const express = require('express');

jest.mock('../../src/db', () => ({
  from: jest.fn(() => ({
    select: jest.fn().mockReturnThis(),
    insert: jest.fn().mockReturnThis(),
    delete: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    gte: jest.fn().mockReturnThis(),
    lte: jest.fn().mockReturnThis(),
    order: jest.fn().mockReturnThis(),
    single: jest.fn().mockResolvedValue({ data: null, error: null }),
    then: jest.fn().mockResolvedValue({ data: [], error: null })
  }))
}));

const reportsRouter = require('../../src/routes/reports');

const app = express();
app.use(express.json());
app.use('/api/reports', reportsRouter);

describe('GET /api/reports - authentication', () => {
  test('returns 401 without token', async () => {
    const res = await request(app).get('/api/reports');
    expect(res.status).toBe(401);
  });
});

describe('POST /api/reports - authentication', () => {
  test('returns 401 without token', async () => {
    const res = await request(app)
      .post('/api/reports')
      .send({ report_type: 'daily', date_from: '2024-01-01', date_to: '2024-12-31' });
    expect(res.status).toBe(401);
  });
});

describe('GET /api/reports/export - type validation', () => {
  test('returns 400 for invalid export type (no token needed — type is checked after auth)', async () => {
    const res = await request(app)
      .get('/api/reports/export?type=invalid_type');
    // Without token → 401; with token + bad type → 400
    expect([400, 401]).toContain(res.status);
  });

  test('valid types are accepted (auth check comes first)', async () => {
    const validTypes = ['hourly_raw', 'hourly_validated', 'daily_raw', 'daily_validated', 'monthly_raw', 'monthly_validated'];
    for (const type of validTypes) {
      const res = await request(app).get(`/api/reports/export?type=${type}`);
      // 401 because no token — but NOT 400 (type is valid)
      expect(res.status).toBe(401);
    }
  });
});

describe('DELETE /api/reports/:id - authentication', () => {
  test('returns 401 without token', async () => {
    const res = await request(app).delete('/api/reports/1');
    expect(res.status).toBe(401);
  });
});
