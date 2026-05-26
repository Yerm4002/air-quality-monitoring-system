const request = require('supertest');
const express = require('express');

jest.mock('../../src/db', () => ({
  from: jest.fn(() => ({
    select: jest.fn().mockReturnThis(),
    order: jest.fn().mockReturnThis(),
    then: jest.fn((resolve) => resolve({ data: [], error: null }))
  }))
}));

const pollutantsRouter = require('../../src/routes/pollutants');

const app = express();
app.use(express.json());
app.use('/api/pollutants', pollutantsRouter);

describe('GET /api/pollutants - public endpoint', () => {
  test('returns 200 without authentication', async () => {
    const res = await request(app).get('/api/pollutants');
    expect(res.status).toBe(200);
  });

  test('returns pollutants array in response', async () => {
    const res = await request(app).get('/api/pollutants');
    expect(res.body).toHaveProperty('pollutants');
    expect(Array.isArray(res.body.pollutants)).toBe(true);
  });
});
