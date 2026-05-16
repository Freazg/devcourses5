const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.3',
    info: {
      title:       'DevCourses API — ЛР №5',
      version:     '1.0.0',
      description: 'API з кешуванням, JWT, rate-limit та Helmet. Лабораторна робота №5 з дисципліни "WEB-орієнтовані технології. Backend розробки".',
      contact:     { name: 'Сас Євгеній Олександрович (ІО-31)' },
      license:     { name: 'ISC' },
    },
    servers: [
      { url: 'http://localhost:3005', description: 'Local dev' },
    ],
    components: {
      securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      },
      schemas: {
        Product: {
          type: 'object',
          properties: {
            id:       { type: 'integer', example: 1 },
            name:     { type: 'string',  example: 'MacBook Pro 14"' },
            price:    { type: 'number',  example: 89000 },
            category: { type: 'string',  enum: ['laptop','phone','audio','tablet','other'] },
            stock:    { type: 'integer', example: 12 },
          },
        },
        Error: {
          type: 'object',
          properties: { error: { type: 'string' }, code: { type: 'string' } },
        },
      },
    },
    tags: [
      { name: 'Auth',     description: 'Реєстрація та аутентифікація' },
      { name: 'Products', description: 'CRUD товарів з кешуванням' },
      { name: 'Analytics',description: 'Статистика кеша та сервера' },
    ],
  },
  apis: ['./routes/*.js'],
};

module.exports = swaggerJsdoc(options);
