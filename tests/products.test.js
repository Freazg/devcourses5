const request = require('supertest');
const app     = require('../server');

describe('Products API', () => {
  describe('GET /products', () => {
    it('повертає 200 та пагінований масив', async () => {
      const res = await request(app).get('/products');
      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveProperty('data');
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body).toHaveProperty('page', 1);
      expect(res.body).toHaveProperty('total');
    });

    it('підтримує пагінацію через ?page та ?limit', async () => {
      const res = await request(app).get('/products?page=1&limit=3');
      expect(res.statusCode).toBe(200);
      expect(res.body.data.length).toBeLessThanOrEqual(3);
    });

    it('фільтрує за категорією', async () => {
      const res = await request(app).get('/products?category=laptop');
      expect(res.statusCode).toBe(200);
      res.body.data.forEach(p => expect(p.category).toBe('laptop'));
    });

    it('віддає X-Cache: MISS при першому запиті та HIT при другому', async () => {
      await request(app).delete('/analytics/cache');
      const r1 = await request(app).get('/products?page=2');
      const r2 = await request(app).get('/products?page=2');
      expect(r1.headers['x-cache']).toBe('MISS');
      expect(r2.headers['x-cache']).toBe('HIT');
    });

    it('повертає 400 при невалідному параметрі', async () => {
      const res = await request(app).get('/products?limit=999');
      expect(res.statusCode).toBe(400);
      expect(res.body).toHaveProperty('error');
    });
  });

  describe('GET /products/:id', () => {
    it('повертає товар за валідним id', async () => {
      const res = await request(app).get('/products/1');
      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveProperty('id', 1);
    });

    it('повертає 404 для неіснуючого id', async () => {
      const res = await request(app).get('/products/99999');
      expect(res.statusCode).toBe(404);
    });
  });

  describe('POST /products — захист JWT', () => {
    it('без токена → 401', async () => {
      const res = await request(app)
        .post('/products')
        .send({ name: 'Test Product', price: 100, category: 'other' });
      expect(res.statusCode).toBe(401);
    });

    it('з валідним admin-токеном → 201', async () => {
      const login = await request(app)
        .post('/auth/login')
        .send({ email: 'admin@devcourses.ua', password: 'Admin123!' });
      expect(login.statusCode).toBe(200);

      const res = await request(app)
        .post('/products')
        .set('Authorization', `Bearer ${login.body.token}`)
        .send({ name: 'New Test Product', price: 5000, category: 'audio', stock: 10 });
      expect(res.statusCode).toBe(201);
      expect(res.body).toHaveProperty('name', 'New Test Product');
    });
  });
});
