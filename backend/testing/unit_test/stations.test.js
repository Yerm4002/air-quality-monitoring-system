const request = require('supertest');
const express = require('express');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'test-secret';

jest.mock('../../src/db', () => ({
  from: jest.fn(() => ({
    select: jest.fn().mockReturnThis(),
    insert: jest.fn().mockReturnThis(),
    update: jest.fn().mockReturnThis(),
    delete: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    order: jest.fn().mockReturnThis(),
    single: jest.fn().mockResolvedValue({ data: { station_id: 1, station_name: 'Test', status: 'active' }, error: null }),
    then: jest.fn((resolve) => resolve({ data: [], error: null }))
  }))
}));

jest.mock('../../src/services/emailService', () => ({
  sendStationDowntimeEmail: jest.fn().mockResolvedValue()
}));

const stationsRouter = require('../../src/routes/stations');

const app = express();
app.use(express.json());
app.use('/api/stations', stationsRouter);

function makeToken(role) {
  return `Bearer ${jwt.sign({ id: 1, role }, 'test-secret')}`;
}

describe('GET /api/stations - public endpoint', () => {
  test('returns 200 and stations array without authentication', async () => {
    const res = await request(app).get('/api/stations');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('stations');
    expect(Array.isArray(res.body.stations)).toBe(true);
  });
});

describe('GET /api/stations/:id/log - authentication', () => {
  test('returns 401 without token', async () => {
    const res = await request(app).get('/api/stations/1/log');
    expect(res.status).toBe(401);
  });
});

describe('POST /api/stations - input validation', () => {
  test('returns 400 when station_name is missing', async () => {
    const res = await request(app)
      .post('/api/stations')
      .set('Authorization', makeToken('admin'))
      .send({ city: 'Zenica', latitude: 44.2, longitude: 17.9, installation_date: '2024-01-01' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  test('returns 400 when city is missing', async () => {
    const res = await request(app)
      .post('/api/stations')
      .set('Authorization', makeToken('admin'))
      .send({ station_name: 'Test', latitude: 44.2, longitude: 17.9, installation_date: '2024-01-01' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  test('returns 400 when latitude is missing', async () => {
    const res = await request(app)
      .post('/api/stations')
      .set('Authorization', makeToken('admin'))
      .send({ station_name: 'Test', city: 'Zenica', longitude: 17.9, installation_date: '2024-01-01' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  test('returns 400 when longitude is missing', async () => {
    const res = await request(app)
      .post('/api/stations')
      .set('Authorization', makeToken('admin'))
      .send({ station_name: 'Test', city: 'Zenica', latitude: 44.2, installation_date: '2024-01-01' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  test('returns 400 when installation_date is missing', async () => {
    const res = await request(app)
      .post('/api/stations')
      .set('Authorization', makeToken('admin'))
      .send({ station_name: 'Test', city: 'Zenica', latitude: 44.2, longitude: 17.9 });
    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });
});

describe('POST /api/stations - role authorization', () => {
  test('returns 403 for verifier role', async () => {
    const res = await request(app)
      .post('/api/stations')
      .set('Authorization', makeToken('verifier'))
      .send({ station_name: 'Test', city: 'Zenica', latitude: 44.2, longitude: 17.9, installation_date: '2024-01-01' });
    expect(res.status).toBe(403);
  });
});

describe('PUT /api/stations/:id - authentication', () => {
  test('returns 401 without token', async () => {
    const res = await request(app).put('/api/stations/1').send({ status: 'inactive' });
    expect(res.status).toBe(401);
  });

  test('returns 403 for verifier role', async () => {
    const res = await request(app)
      .put('/api/stations/1')
      .set('Authorization', makeToken('verifier'))
      .send({ status: 'inactive' });
    expect(res.status).toBe(403);
  });
});

describe('DELETE /api/stations/:id - authentication', () => {
  test('returns 401 without token', async () => {
    const res = await request(app).delete('/api/stations/1');
    expect(res.status).toBe(401);
  });

  test('returns 403 for verifier role', async () => {
    const res = await request(app)
      .delete('/api/stations/1')
      .set('Authorization', makeToken('verifier'));
    expect(res.status).toBe(403);
  });
});
