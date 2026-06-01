const request = require('supertest');
const express = require('express');

jest.mock('../../src/db', () => ({
  from: jest.fn(() => ({
    select: jest.fn().mockReturnThis(),
    insert: jest.fn().mockReturnThis(),
    upsert: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    order: jest.fn().mockReturnThis(),
    single: jest.fn().mockResolvedValue({ data: null, error: null }),
    then: jest.fn((resolve) => resolve({ data: [], error: null }))
  }))
}));

jest.mock('../../src/services/emailService', () => ({
  sendContactEmail: jest.fn().mockResolvedValue()
}));

const publicRouter = require('../../src/routes/public');

const app = express();
app.use(express.json());
app.use('/api/public', publicRouter);

describe('POST /api/public/subscribe - email validation', () => {
  test('returns 400 when email is missing', async () => {
    const res = await request(app)
      .post('/api/public/subscribe')
      .send({ region: 'Zenica' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  test('returns 400 for invalid email format', async () => {
    const res = await request(app)
      .post('/api/public/subscribe')
      .send({ email: 'not-an-email' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  test('returns 400 for email without domain', async () => {
    const res = await request(app)
      .post('/api/public/subscribe')
      .send({ email: 'user@' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });
});

describe('POST /api/public/contact - input validation', () => {
  test('returns 400 when name is missing', async () => {
    const res = await request(app)
      .post('/api/public/contact')
      .send({ email: 'test@test.com', message: 'Hello' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  test('returns 400 when email is missing', async () => {
    const res = await request(app)
      .post('/api/public/contact')
      .send({ name: 'Test', message: 'Hello' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  test('returns 400 when message is missing', async () => {
    const res = await request(app)
      .post('/api/public/contact')
      .send({ name: 'Test', email: 'test@test.com' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  test('returns 400 when fields are empty strings', async () => {
    const res = await request(app)
      .post('/api/public/contact')
      .send({ name: '   ', email: '   ', message: '   ' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });
});

describe('GET /api/public/statistics/daily - query param validation', () => {
  test('returns 400 when station_id is missing', async () => {
    const res = await request(app).get('/api/public/statistics/daily?pollutant_name=PM10');
    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  test('returns 400 when pollutant_name is missing', async () => {
    const res = await request(app).get('/api/public/statistics/daily?station_id=1');
    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  test('returns 400 when both params are missing', async () => {
    const res = await request(app).get('/api/public/statistics/daily');
    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });
});

describe('GET /api/public/statistics/monthly - query param validation', () => {
  test('returns 400 when station_id is missing', async () => {
    const res = await request(app).get('/api/public/statistics/monthly?pollutant_name=PM10');
    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  test('returns 400 when pollutant_name is missing', async () => {
    const res = await request(app).get('/api/public/statistics/monthly?station_id=1');
    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });
});

describe('GET /api/public/statistics/yearly - query param validation', () => {
  test('returns 400 when station_id is missing', async () => {
    const res = await request(app).get('/api/public/statistics/yearly?pollutant_name=PM10');
    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  test('returns 400 when pollutant_name is missing', async () => {
    const res = await request(app).get('/api/public/statistics/yearly?station_id=1');
    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });
});
