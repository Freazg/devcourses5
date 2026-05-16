/**
 * Бенчмарк продуктивності з кешем vs без кешу.
 * Робить N послідовних GET /products і вимірює час.
 *
 * Запуск:  node benchmark/compare.js
 * Потрібен запущений сервер на :3005
 */
const http = require('http');

const HOST  = 'localhost';
const PORT  = 3005;
const N     = 50;

const get = (path) => new Promise((resolve, reject) => {
  const start = Date.now();
  http.get({ host: HOST, port: PORT, path }, res => {
    let body = '';
    res.on('data', c => body += c);
    res.on('end', () => resolve({
      status:  res.statusCode,
      cache:   res.headers['x-cache'],
      time:    Date.now() - start,
      size:    body.length,
    }));
  }).on('error', reject);
});

const stats = (arr) => {
  const sorted = [...arr].sort((a, b) => a - b);
  const sum = arr.reduce((a, b) => a + b, 0);
  return {
    min:    Math.min(...arr),
    max:    Math.max(...arr),
    avg:    +(sum / arr.length).toFixed(2),
    p50:    sorted[Math.floor(sorted.length * 0.50)],
    p95:    sorted[Math.floor(sorted.length * 0.95)],
    p99:    sorted[Math.floor(sorted.length * 0.99)],
  };
};

(async () => {
  console.log(`\n╔══════════════════════════════════════════════╗`);
  console.log(`║  DevCourses Lab 5 — Cache vs No-Cache Bench  ║`);
  console.log(`╚══════════════════════════════════════════════╝\n`);

  // Скинути кеш
  await new Promise((r, e) => {
    const req = http.request({ host: HOST, port: PORT, path: '/analytics/cache', method: 'DELETE' }, res => {
      res.on('data', () => {});
      res.on('end', r);
    });
    req.on('error', e);
    req.end();
  });

  // ── 1. Без кешу (різні URL — щоб кеш промахувся щоразу) ──
  console.log(`▶ Виконую ${N} запитів БЕЗ кешу (різні query)…`);
  const noCacheTimes = [];
  for (let i = 0; i < N; i++) {
    const r = await get(`/products?page=1&limit=10&_t=${i}`);
    noCacheTimes.push(r.time);
  }
  const noCacheStats = stats(noCacheTimes);

  // ── 2. З кешем (один URL — кеш гріється і HIT-ить) ──
  console.log(`▶ Виконую ${N} запитів З кешем (однаковий URL)…`);
  const cachedTimes = [];
  for (let i = 0; i < N; i++) {
    const r = await get('/products?page=1&limit=10');
    cachedTimes.push(r.time);
  }
  const cachedStats = stats(cachedTimes);

  // ── Результати ──
  console.log(`\n┌─────────────┬────────────┬────────────┬─────────┐`);
  console.log(`│ Метрика     │ Без кешу   │ З кешем    │ Швидше  │`);
  console.log(`├─────────────┼────────────┼────────────┼─────────┤`);
  ['min','avg','p50','p95','p99','max'].forEach(k => {
    const a = noCacheStats[k], b = cachedStats[k];
    const ratio = b > 0 ? (a / b).toFixed(1) + 'x' : '∞';
    console.log(`│ ${k.padEnd(11)} │ ${String(a + ' мс').padEnd(10)} │ ${String(b + ' мс').padEnd(10)} │ ${ratio.padEnd(7)} │`);
  });
  console.log(`└─────────────┴────────────┴────────────┴─────────┘`);

  const stat = await get('/analytics/stats');
  console.log('\nCache stats →', JSON.parse(await new Promise(r => http.get({ host: HOST, port: PORT, path: '/analytics/stats' }, res => {
    let b=''; res.on('data', c => b+=c); res.on('end', () => r(b));
  }))).cache);

  process.exit(0);
})();
