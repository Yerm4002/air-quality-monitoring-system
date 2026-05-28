const request = require('supertest');
const express = require('express');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'test-secret';

jest.mock('../../src/db', () => ({
  from: jest.fn(() => ({
    select: jest.fn().mockReturnThis(),
    insert: jest.fn().mockReturnThis(),
    update: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    order: jest.fn().mockReturnThis(),
    single: jest.fn().mockResolvedValue({ data: { alert_id: 1, stations: {}, pollutants: {} }, error: null }),
    then: jest.fn().mockResolvedValue({ data: [], error: null })
  }))
}));

jest.mock('../../src/services/emailService', () => ({
  sendAlertEmail: jest.fn().mockResolvedValue()
}));

const alertsRouter = require('../../src/routes/alerts');

const app = express();
app.use(express.json());
app.use('/api/alerts', alertsRouter);

function makeToken(role) {
  return `Bearer ${jwt.sign({ id: 1, role }, 'test-secret')}`;
}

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

describe('POST /api/alerts - input validation', () => {
  test('returns 400 when station_id is missing', async () => {
    const res = await request(app)
      .post('/api/alerts')
      .set('Authorization', makeToken('admin'))
      .send({ alert_level: 'high', message: 'Test alert' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  test('returns 400 when alert_level is missing', async () => {
    const res = await request(app)
      .post('/api/alerts')
      .set('Authorization', makeToken('admin'))
      .send({ station_id: 1, message: 'Test alert' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  test('returns 400 when message is missing', async () => {
    const res = await request(app)
      .post('/api/alerts')
      .set('Authorization', makeToken('admin'))
      .send({ station_id: 1, alert_level: 'high' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });
});

describe('POST /api/alerts - role authorization', () => {
  test('returns 403 for verifier role', async () => {
    const res = await request(app)
      .post('/api/alerts')
      .set('Authorization', makeToken('verifier'))
      .send({ station_id: 1, alert_level: 'high', message: 'Test' });
    expect(res.status).toBe(403);
  });
});

describe('PUT /api/alerts/:id/resolve - authentication', () => {
  test('returns 401 without token', async () => {
    const res = await request(app).put('/api/alerts/1/resolve');
    expect(res.status).toBe(401);
  });
});

describe('PUT /api/alerts/:id/resolve - role authorization', () => {
  test('returns 403 for verifier role', async () => {
    const res = await request(app)
      .put('/api/alerts/1/resolve')
      .set('Authorization', makeToken('verifier'));
    expect(res.status).toBe(403);
  });
});
