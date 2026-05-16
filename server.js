require('dotenv').config();
const express     = require('express');
const helmet      = require('helmet');
const compression = require('compression');
const cors        = require('cors');
const swaggerUi   = require('swagger-ui-express');

const swaggerSpec     = require('./docs/swagger');
const { generalLimiter } = require('./middleware/rateLimiter');
const { errorHandler, notFound } = require('./middleware/errorHandler');

const productsRouter  = require('./routes/products');
const authRouter      = require('./routes/auth');
const analyticsRouter = require('./routes/analytics');

const app  = express();
const PORT = Number(process.env.PORT) || 3005;

// ── Безпека ──────────────────────────────────────────────────────────────────
app.use(helmet());                            // 15 security headers
app.use(cors({ origin: true, credentials: true }));
app.use(compression());                        // gzip → менший розмір відповідей
app.use(express.json({ limit: '10kb' }));      // обмеження payload — anti-DoS
app.use(generalLimiter);                       // 100 req/min global

// ── Маршрути ─────────────────────────────────────────────────────────────────
app.get('/', (req, res) => res.json({
  name:    'DevCourses API — ЛР №5',
  version: '1.0.0',
  docs:    '/api-docs',
  endpoints: {
    'GET  /products':            'Список товарів (cached 60s, paginated)',
    'GET  /products/:id':        'Один товар (cached 120s)',
    'POST /products':            'Створити товар (admin only)',
    'PUT  /products/:id':        'Оновити товар (admin only)',
    'DEL  /products/:id':        'Видалити товар (admin only)',
    'POST /auth/register':       'Реєстрація',
    'POST /auth/login':          'Вхід → JWT token',
    'GET  /analytics/stats':     'Cache hit/miss + process info',
    'DEL  /analytics/cache':     'Скинути кеш',
  },
}));

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.use('/products',  productsRouter);
app.use('/auth',      authRouter);
app.use('/analytics', analyticsRouter);

// ── Обробка помилок ──────────────────────────────────────────────────────────
app.use(notFound);
app.use(errorHandler);

// ── Старт ────────────────────────────────────────────────────────────────────
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`[devcourses-lab5] Server running on port ${PORT}`);
    console.log(`[devcourses-lab5] Docs:  http://localhost:${PORT}/api-docs`);
    console.log(`[devcourses-lab5] Cache: ${process.env.CACHE_DRIVER || 'memory'}`);
  });
}

module.exports = app;
