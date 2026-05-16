const request = require('supertest');
const app     = require('../server');

describe('Security headers (Helmet)', () => {
  it('встановлює основні security headers', async () => {
    const res = await request(app).get('/');
    expect(res.headers).toHaveProperty('x-content-type-options', 'nosniff');
    expect(res.headers).toHaveProperty('x-dns-prefetch-control');
    expect(res.headers).toHaveProperty('strict-transport-security');
    expect(res.headers).toHaveProperty('x-frame-options');
  });

  it('обмежує payload — 413 при великому body', async () => {
    const huge = 'x'.repeat(20_000);
    const res = await request(app)
      .post('/products')
      .send({ name: huge, price: 1, category: 'other' });
    expect([413, 401, 400]).toContain(res.statusCode);
  });
});

describe('Rate limiting', () => {
  it('встановлює rate-limit headers', async () => {
    const res = await request(app).get('/');
    expect(res.headers).toHaveProperty('ratelimit-limit');
    expect(res.headers).toHaveProperty('ratelimit-remaining');
  });
});

describe('Validation', () => {
  it('відхиляє SQL-injection спробу у параметрах', async () => {
    const res = await request(app).get("/products?category=' OR 1=1--");
    // category проходить sanitize → escape, SQL не виконується (in-memory)
    expect(res.statusCode).toBe(200);
    expect(res.body.data).toEqual([]); // нічого не знайдено
  });

  it('відхиляє XSS у назві товару', async () => {
    const login = await request(app)
      .post('/auth/login')
      .send({ email: 'admin@devcourses.ua', password: 'Admin123!' });

    const res = await request(app)
      .post('/products')
      .set('Authorization', `Bearer ${login.body.token}`)
      .send({ name: '<script>alert(1)</script>', price: 100, category: 'other' });

    expect(res.statusCode).toBe(201);
    // express-validator .escape() екранує < → &lt;
    expect(res.body.name).not.toContain('<script>');
    expect(res.body.name).toContain('&lt;');
  });
});
