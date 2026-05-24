const request = require('supertest');
const express = require('express');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'test-secret';

jest.mock('../../src/db', () => ({
  from: jest.fn(() => ({
    select: jest.fn().mockReturnThis(),
    insert: jest.fn().mockReturnThis(),
    update: jest.fn().mockReturnThis(),
    upsert: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    order: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    single: jest.fn().mockResolvedValue({ data: { measurement_id: 1 }, error: null }),
    then: jest.fn().mockResolvedValue({ data: [], error: null })
  }))
}));

const measurementsRouter = require('../../src/routes/measurements');

const app = express();
app.use(express.json());
app.use('/api/measurements', measurementsRouter);

function makeToken(role) {
  return `Bearer ${jwt.sign({ id: 1, role }, 'test-secret')}`;
}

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

describe('POST /api/measurements - input validation', () => {
  test('returns 400 when station_id is missing', async () => {
    const res = await request(app)
      .post('/api/measurements')
      .set('Authorization', makeToken('admin'))
      .send({ pollutant_id: 1, value: 50 });
    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  test('returns 400 when pollutant_id is missing', async () => {
    const res = await request(app)
      .post('/api/measurements')
      .set('Authorization', makeToken('admin'))
      .send({ station_id: 1, value: 50 });
    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  test('returns 400 when value is missing', async () => {
    const res = await request(app)
      .post('/api/measurements')
      .set('Authorization', makeToken('admin'))
      .send({ station_id: 1, pollutant_id: 1 });
    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });
});

describe('POST /api/measurements - role authorization', () => {
  test('returns 403 for verifier role', async () => {
    const res = await request(app)
      .post('/api/measurements')
      .set('Authorization', makeToken('verifier'))
      .send({ station_id: 1, pollutant_id: 1, value: 50 });
    expect(res.status).toBe(403);
  });
});

describe('PUT /api/measurements/:id/validate - authentication', () => {
  test('returns 401 without token', async () => {
    const res = await request(app)
      .put('/api/measurements/1/validate')
      .send({ validation_status: 'accepted' });
    expect(res.status).toBe(401);
  });
});

describe('PUT /api/measurements/:id/validate - input validation', () => {
  test('returns 400 for invalid validation status', async () => {
    const res = await request(app)
      .put('/api/measurements/1/validate')
      .set('Authorization', makeToken('verifier'))
      .send({ validation_status: 'invalid_status' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });
});

describe('PUT /api/measurements/:id/validate - role authorization', () => {
  test('returns 403 for data_admin role', async () => {
    const res = await request(app)
      .put('/api/measurements/1/validate')
      .set('Authorization', makeToken('data_admin'))
      .send({ validation_status: 'accepted' });
    expect(res.status).toBe(403);
  });
});
