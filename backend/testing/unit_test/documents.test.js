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
    single: jest.fn().mockResolvedValue({ data: { document_id: 1 }, error: null }),
    then: jest.fn((resolve) => resolve({ data: [], error: null }))
  }))
}));

const documentsRouter = require('../../src/routes/documents');

const app = express();
app.use(express.json());
app.use('/api/documents', documentsRouter);

function makeToken(role) {
  return `Bearer ${jwt.sign({ id: 1, role }, 'test-secret')}`;
}

describe('GET /api/documents - authentication', () => {
  test('returns 401 without token', async () => {
    const res = await request(app).get('/api/documents');
    expect(res.status).toBe(401);
  });
});

describe('GET /api/documents/:id - authentication', () => {
  test('returns 401 without token', async () => {
    const res = await request(app).get('/api/documents/1');
    expect(res.status).toBe(401);
  });
});

describe('POST /api/documents - input validation', () => {
  test('returns 400 when title is missing', async () => {
    const res = await request(app)
      .post('/api/documents')
      .set('Authorization', makeToken('admin'))
      .send({ file_base64: 'abc123', category: 'izvjestaji' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  test('returns 400 when file_base64 is missing', async () => {
    const res = await request(app)
      .post('/api/documents')
      .set('Authorization', makeToken('admin'))
      .send({ title: 'Test dokument', category: 'izvjestaji' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  test('returns 400 for invalid category', async () => {
    const res = await request(app)
      .post('/api/documents')
      .set('Authorization', makeToken('admin'))
      .send({ title: 'Test', file_base64: 'abc123', category: 'invalid_category' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });
});

describe('POST /api/documents - role authorization', () => {
  test('returns 401 without token', async () => {
    const res = await request(app).post('/api/documents').send({ title: 'Test', file_base64: 'abc' });
    expect(res.status).toBe(401);
  });

  test('returns 403 for verifier role', async () => {
    const res = await request(app)
      .post('/api/documents')
      .set('Authorization', makeToken('verifier'))
      .send({ title: 'Test', file_base64: 'abc', category: 'izvjestaji' });
    expect(res.status).toBe(403);
  });
});

describe('PUT /api/documents/:id - input validation', () => {
  test('returns 400 for invalid category', async () => {
    const res = await request(app)
      .put('/api/documents/1')
      .set('Authorization', makeToken('admin'))
      .send({ category: 'invalid_category' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });
});

describe('PUT /api/documents/:id - role authorization', () => {
  test('returns 401 without token', async () => {
    const res = await request(app).put('/api/documents/1').send({ title: 'Updated' });
    expect(res.status).toBe(401);
  });

  test('returns 403 for verifier role', async () => {
    const res = await request(app)
      .put('/api/documents/1')
      .set('Authorization', makeToken('verifier'))
      .send({ title: 'Updated' });
    expect(res.status).toBe(403);
  });
});

describe('DELETE /api/documents/:id - role authorization', () => {
  test('returns 401 without token', async () => {
    const res = await request(app).delete('/api/documents/1');
    expect(res.status).toBe(401);
  });

  test('returns 403 for data_admin role', async () => {
    const res = await request(app)
      .delete('/api/documents/1')
      .set('Authorization', makeToken('data_admin'));
    expect(res.status).toBe(403);
  });

  test('returns 403 for verifier role', async () => {
    const res = await request(app)
      .delete('/api/documents/1')
      .set('Authorization', makeToken('verifier'));
    expect(res.status).toBe(403);
  });
});
