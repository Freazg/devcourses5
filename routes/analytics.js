const express = require('express');
const cache   = require('../config/cache');

const router = express.Router();

// Лічильники запитів за процес
let hits   = 0;
let misses = 0;

router.use((req, res, next) => {
  res.on('finish', () => {
    const cacheHeader = res.getHeader('X-Cache');
    if (cacheHeader === 'HIT')  hits++;
    if (cacheHeader === 'MISS') misses++;
  });
  next();
});

router.get('/stats', async (req, res) => {
  const stats = await cache.stats();
  const total = hits + misses;
  const hitRate = total > 0 ? ((hits / total) * 100).toFixed(2) + '%' : '0%';

  res.json({
    cache: {
      driver:  cache.driver,
      hits, misses, hitRate,
      details: stats,
    },
    process: {
      uptime:        `${Math.floor(process.uptime())}с`,
      memoryMB:      (process.memoryUsage().heapUsed / 1024 / 1024).toFixed(2),
      nodeVersion:   process.version,
    },
    timestamp: new Date().toISOString(),
  });
});

router.delete('/cache', async (req, res) => {
  await cache.flush();
  hits = 0; misses = 0;
  res.json({ message: 'Cache flushed' });
});

module.exports = router;
