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
    single: jest.fn().mockResolvedValue({ data: { network_id: 1, network_name: 'Test' }, error: null }),
    then: jest.fn((resolve) => resolve({ data: [], error: null }))
  }))
}));

const networksRouter = require('../../src/routes/networks');

const app = express();
app.use(express.json());
app.use('/api/networks', networksRouter);

function makeToken(role) {
  return `Bearer ${jwt.sign({ id: 1, role }, 'test-secret')}`;
}

describe('GET /api/networks - authentication', () => {
  test('returns 401 without token', async () => {
    const res = await request(app).get('/api/networks');
    expect(res.status).toBe(401);
  });
});

describe('GET /api/networks/:id - authentication', () => {
  test('returns 401 without token', async () => {
    const res = await request(app).get('/api/networks/1');
    expect(res.status).toBe(401);
  });
});

describe('POST /api/networks - input validation', () => {
  test('returns 400 when network_name is missing', async () => {
    const res = await request(app)
      .post('/api/networks')
      .set('Authorization', makeToken('admin'))
      .send({ description: 'Some description' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });
});

describe('POST /api/networks - role authorization', () => {
  test('returns 401 without token', async () => {
    const res = await request(app).post('/api/networks').send({ network_name: 'Test' });
    expect(res.status).toBe(401);
  });

  test('returns 403 for verifier role', async () => {
    const res = await request(app)
      .post('/api/networks')
      .set('Authorization', makeToken('verifier'))
      .send({ network_name: 'Test' });
    expect(res.status).toBe(403);
  });
});

describe('PUT /api/networks/:id - role authorization', () => {
  test('returns 401 without token', async () => {
    const res = await request(app).put('/api/networks/1').send({ network_name: 'Updated' });
    expect(res.status).toBe(401);
  });

  test('returns 403 for verifier role', async () => {
    const res = await request(app)
      .put('/api/networks/1')
      .set('Authorization', makeToken('verifier'))
      .send({ network_name: 'Updated' });
    expect(res.status).toBe(403);
  });
});

describe('DELETE /api/networks/:id - role authorization', () => {
  test('returns 401 without token', async () => {
    const res = await request(app).delete('/api/networks/1');
    expect(res.status).toBe(401);
  });

  test('returns 403 for data_admin role', async () => {
    const res = await request(app)
      .delete('/api/networks/1')
      .set('Authorization', makeToken('data_admin'));
    expect(res.status).toBe(403);
  });

  test('returns 403 for verifier role', async () => {
    const res = await request(app)
      .delete('/api/networks/1')
      .set('Authorization', makeToken('verifier'));
    expect(res.status).toBe(403);
  });
});

describe('POST /api/networks/:id/stations/:stationId - role authorization', () => {
  test('returns 401 without token', async () => {
    const res = await request(app).post('/api/networks/1/stations/2');
    expect(res.status).toBe(401);
  });

  test('returns 403 for verifier role', async () => {
    const res = await request(app)
      .post('/api/networks/1/stations/2')
      .set('Authorization', makeToken('verifier'));
    expect(res.status).toBe(403);
  });
});

describe('DELETE /api/networks/:id/stations/:stationId - role authorization', () => {
  test('returns 401 without token', async () => {
    const res = await request(app).delete('/api/networks/1/stations/2');
    expect(res.status).toBe(401);
  });

  test('returns 403 for verifier role', async () => {
    const res = await request(app)
      .delete('/api/networks/1/stations/2')
      .set('Authorization', makeToken('verifier'));
    expect(res.status).toBe(403);
  });
});
