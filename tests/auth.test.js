const request = require('supertest');
const app     = require('../server');

describe('Auth API', () => {
  describe('POST /auth/login', () => {
    it('повертає JWT при валідних кредах', async () => {
      const res = await request(app)
        .post('/auth/login')
        .send({ email: 'admin@devcourses.ua', password: 'Admin123!' });
      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveProperty('token');
      expect(typeof res.body.token).toBe('string');
    });

    it('повертає 401 при невірному паролі', async () => {
      const res = await request(app)
        .post('/auth/login')
        .send({ email: 'admin@devcourses.ua', password: 'wrongpassword' });
      expect(res.statusCode).toBe(401);
    });

    it('повертає 400 при невалідному форматі email', async () => {
      const res = await request(app)
        .post('/auth/login')
        .send({ email: 'not-an-email', password: 'x' });
      expect(res.statusCode).toBe(400);
    });
  });

  describe('POST /auth/register', () => {
    it('відхиляє слабкий пароль', async () => {
      const res = await request(app)
        .post('/auth/register')
        .send({ email: `weak${Date.now()}@test.com`, password: '12345', name: 'Test' });
      expect(res.statusCode).toBe(400);
    });

    it('реєструє користувача з валідним паролем', async () => {
      const email = `user${Date.now()}@test.com`;
      const res = await request(app)
        .post('/auth/register')
        .send({ email, password: 'Strong123!', name: 'Test User' });
      expect(res.statusCode).toBe(201);
      expect(res.body).toHaveProperty('token');
      expect(res.body.user).toHaveProperty('email', email);
    });
  });
});
