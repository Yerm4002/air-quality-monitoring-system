const request = require('supertest');
const express = require('express');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'test-secret';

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
    then: jest.fn((resolve) => resolve({ data: [], error: null }))
  }))
}));

const reportsRouter = require('../../src/routes/reports');

const app = express();
app.use(express.json());
app.use('/api/reports', reportsRouter);

function makeToken(role) {
  return `Bearer ${jwt.sign({ id: 1, role }, 'test-secret')}`;
}

describe('GET /api/reports - authentication', () => {
  test('returns 401 without token', async () => {
    const res = await request(app).get('/api/reports');
    expect(res.status).toBe(401);
  });
});

describe('GET /api/reports/export - type validation', () => {
  test('returns 401 for invalid type without token', async () => {
    const res = await request(app).get('/api/reports/export?type=invalid_type');
    expect([400, 401]).toContain(res.status);
  });

  test('valid types pass type check (auth runs first so 401 expected)', async () => {
    const validTypes = ['hourly_raw', 'hourly_validated', 'daily_raw', 'daily_validated', 'monthly_raw', 'monthly_validated'];
    for (const type of validTypes) {
      const res = await request(app).get(`/api/reports/export?type=${type}`);
      expect(res.status).toBe(401);
    }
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

describe('POST /api/reports - input validation', () => {
  test('returns 400 when report_type is missing', async () => {
    const res = await request(app)
      .post('/api/reports')
      .set('Authorization', makeToken('admin'))
      .send({ date_from: '2024-01-01', date_to: '2024-12-31' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  test('returns 400 when date_from is missing', async () => {
    const res = await request(app)
      .post('/api/reports')
      .set('Authorization', makeToken('admin'))
      .send({ report_type: 'daily', date_to: '2024-12-31' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  test('returns 400 when date_to is missing', async () => {
    const res = await request(app)
      .post('/api/reports')
      .set('Authorization', makeToken('admin'))
      .send({ report_type: 'daily', date_from: '2024-01-01' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });
});

describe('POST /api/reports - role authorization', () => {
  test('returns 403 for verifier role', async () => {
    const res = await request(app)
      .post('/api/reports')
      .set('Authorization', makeToken('verifier'))
      .send({ report_type: 'daily', date_from: '2024-01-01', date_to: '2024-12-31' });
    expect(res.status).toBe(403);
  });
});

describe('DELETE /api/reports/:id - authentication', () => {
  test('returns 401 without token', async () => {
    const res = await request(app).delete('/api/reports/1');
    expect(res.status).toBe(401);
  });
});

describe('DELETE /api/reports/:id - role authorization', () => {
  test('returns 403 for data_admin role', async () => {
    const res = await request(app)
      .delete('/api/reports/1')
      .set('Authorization', makeToken('data_admin'));
    expect(res.status).toBe(403);
  });

  test('returns 403 for verifier role', async () => {
    const res = await request(app)
      .delete('/api/reports/1')
      .set('Authorization', makeToken('verifier'));
    expect(res.status).toBe(403);
  });
});
