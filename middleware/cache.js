const cache = require('../config/cache');

/**
 * Cache-Aside middleware:
 *  1. Перевіряє кеш за ключем (URL + sorted query).
 *  2. Якщо HIT — повертає кешовану відповідь і встановлює header X-Cache: HIT.
 *  3. Якщо MISS — обгортає res.json для збереження результату в кеш.
 */
const cacheMiddleware = (ttl = 60) => async (req, res, next) => {
  if (req.method !== 'GET') return next();

  const key = req.originalUrl;
  const cached = await cache.get(key);

  if (cached) {
    res.setHeader('X-Cache', 'HIT');
    res.setHeader('X-Cache-Key', key);
    return res.json(cached);
  }

  res.setHeader('X-Cache', 'MISS');
  const originalJson = res.json.bind(res);
  res.json = (body) => {
    cache.set(key, body, ttl).catch(() => {});
    return originalJson(body);
  };
  next();
};

/**
 * Інвалідація кешу за префіксом ключа (для не-Redis драйверів).
 * Використовується після POST/PUT/DELETE-операцій.
 */
const invalidate = async (...keys) => {
  for (const k of keys) await cache.del(k);
};

module.exports = { cacheMiddleware, invalidate };
