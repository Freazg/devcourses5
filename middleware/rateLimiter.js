const rateLimit = require('express-rate-limit');

// Загальний ліміт: 100 запитів / хвилину з одного IP
const generalLimiter = rateLimit({
  windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 60_000,
  max:      Number(process.env.RATE_LIMIT_MAX)        || 100,
  standardHeaders: true,
  legacyHeaders:   false,
  message: { error: 'Too many requests', retryAfter: '1 minute' },
});

// Строгіший ліміт для аутентифікації: 5 спроб / хвилину
const authLimiter = rateLimit({
  windowMs: 60_000,
  max:      Number(process.env.AUTH_RATE_LIMIT_MAX) || 5,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders:   false,
  message: { error: 'Too many login attempts. Try again in 1 minute.' },
});

module.exports = { generalLimiter, authLimiter };
