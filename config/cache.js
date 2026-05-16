/**
 * Абстракція над кеш-сховищем.
 * Підтримує два драйвери: in-memory (node-cache) та Redis.
 * Драйвер обирається через CACHE_DRIVER у .env.
 */
const NodeCache = require('node-cache');
const redis     = require('redis');

const TTL    = Number(process.env.CACHE_TTL) || 60;
const DRIVER = process.env.CACHE_DRIVER || 'memory';

class MemoryCache {
  constructor() {
    this.client = new NodeCache({ stdTTL: TTL, checkperiod: 30 });
    this.driver = 'memory';
  }
  async get(key)            { return this.client.get(key); }
  async set(key, value, ttl = TTL) { this.client.set(key, value, ttl); }
  async del(key)            { this.client.del(key); }
  async flush()             { this.client.flushAll(); }
  async stats()             { return this.client.getStats(); }
}

class RedisCache {
  constructor() {
    this.driver = 'redis';
    this.client = redis.createClient({ url: process.env.REDIS_URL || 'redis://localhost:6379' });
    this.connected = false;
    this.client.on('error', err => console.warn('[redis]', err.message));
    this.client.connect().then(() => { this.connected = true; }).catch(() => {});
  }
  async get(key) {
    if (!this.connected) return null;
    const v = await this.client.get(key);
    return v ? JSON.parse(v) : null;
  }
  async set(key, value, ttl = TTL) {
    if (!this.connected) return;
    await this.client.set(key, JSON.stringify(value), { EX: ttl });
  }
  async del(key)   { if (this.connected) await this.client.del(key); }
  async flush()    { if (this.connected) await this.client.flushAll(); }
  async stats()    { return { driver: 'redis', connected: this.connected }; }
}

module.exports = DRIVER === 'redis' ? new RedisCache() : new MemoryCache();
