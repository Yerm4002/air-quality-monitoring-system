const request = require('supertest');
const express = require('express');

jest.mock('../../src/db', () => ({
  from: jest.fn(() => ({
    select: jest.fn().mockReturnThis(),
    insert: jest.fn().mockReturnThis(),
    update: jest.fn().mockReturnThis(),
    upsert: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    order: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    single: jest.fn().mockResolvedValue({ data: null, error: null }),
    then: jest.fn().mockResolvedValue({ data: [], error: null })
  }))
}));

const measurementsRouter = require('../../src/routes/measurements');

const app = express();
app.use(express.json());
app.use('/api/measurements', measurementsRouter);

describe('GET /api/measurements - authentication', () => {
  test('returns 401 without token', async () => {
    const res = await request(app).get('/api/measurements');
    expect(res.status).toBe(401);
  });
});

describe('GET /api/measurements/station/:stationId - authentication', () => {
  test('returns 401 without token', async () => {
    const res = await request(app).get('/api/measurements/station/1');
    expect(res.status).toBe(401);
  });
});

describe('POST /api/measurements - authentication and validation', () => {
  test('returns 401 without token', async () => {
    const res = await request(app)
      .post('/api/measurements')
      .send({ station_id: 1, pollutant_id: 1, value: 50 });
    expect(res.status).toBe(401);
  });
});

describe('PUT /api/measurements/:id/validate - validation status check', () => {
  test('returns 401 without token', async () => {
    const res = await request(app)
      .put('/api/measurements/1/validate')
      .send({ validation_status: 'accepted' });
    expect(res.status).toBe(401);
  });
});
