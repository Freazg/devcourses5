const express = require('express');
const { body, query, param, validationResult } = require('express-validator');
const { cacheMiddleware, invalidate } = require('../middleware/cache');
const { authMiddleware, adminOnly }   = require('../middleware/auth');

const router = express.Router();

// ── In-memory імітація БД ────────────────────────────────────────────────────
let products = [
  { id: 1, name: 'MacBook Pro 14"',      price: 89000, category: 'laptop', stock: 12 },
  { id: 2, name: 'iPhone 15 Pro',         price: 52000, category: 'phone',  stock: 30 },
  { id: 3, name: 'Sony WH-1000XM5',       price: 13500, category: 'audio',  stock: 50 },
  { id: 4, name: 'Dell XPS 13',           price: 65000, category: 'laptop', stock: 18 },
  { id: 5, name: 'Samsung Galaxy S24',    price: 38000, category: 'phone',  stock: 25 },
  { id: 6, name: 'AirPods Pro',           price: 11500, category: 'audio',  stock: 80 },
  { id: 7, name: 'iPad Air',              price: 28000, category: 'tablet', stock: 22 },
  { id: 8, name: 'Lenovo ThinkPad X1',    price: 72000, category: 'laptop', stock: 8 },
  { id: 9, name: 'Bose QuietComfort 45',  price: 12000, category: 'audio',  stock: 35 },
  { id: 10,name: 'Google Pixel 8',        price: 32000, category: 'phone',  stock: 15 },
];

// Імітація повільної БД (50 мс)
const simulateDbDelay = () => new Promise(r => setTimeout(r, 50));

// Хелпер: повернути 400 при помилках валідації
const validate = (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({ error: 'Validation failed', details: errors.array() });
    return false;
  }
  return true;
};

// ── GET /products — з кешуванням і пагінацією ────────────────────────────────
/**
 * @swagger
 * /products:
 *   get:
 *     summary: Список товарів (з кешем 60с)
 *     tags: [Products]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 10 }
 *       - in: query
 *         name: category
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Пагінований список товарів
 */
router.get('/',
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
  query('category').optional().isString().trim().escape(),
  cacheMiddleware(60),
  async (req, res, next) => {
    try {
      if (!validate(req, res)) return;

      await simulateDbDelay();

      const page     = req.query.page  || 1;
      const limit    = req.query.limit || 10;
      const category = req.query.category;

      let result = category ? products.filter(p => p.category === category) : products;
      const total = result.length;
      result = result.slice((page - 1) * limit, page * limit);

      res.json({
        page, limit, total, totalPages: Math.ceil(total / limit),
        data: result,
      });
    } catch (err) { next(err); }
  }
);

// ── GET /products/:id ────────────────────────────────────────────────────────
router.get('/:id',
  param('id').isInt({ min: 1 }).toInt(),
  cacheMiddleware(120),
  async (req, res, next) => {
    try {
      if (!validate(req, res)) return;
      await simulateDbDelay();
      const product = products.find(p => p.id === req.params.id);
      if (!product) return res.status(404).json({ error: 'Product not found' });
      res.json(product);
    } catch (err) { next(err); }
  }
);

// ── POST /products — захищений ─────────────────────────────────────────────
router.post('/',
  authMiddleware, adminOnly,
  body('name').isString().isLength({ min: 3, max: 150 }).trim().escape(),
  body('price').isFloat({ min: 0 }),
  body('category').isIn(['laptop', 'phone', 'audio', 'tablet', 'other']),
  body('stock').optional().isInt({ min: 0 }),
  async (req, res, next) => {
    try {
      if (!validate(req, res)) return;
      const product = {
        id: products.length ? Math.max(...products.map(p => p.id)) + 1 : 1,
        ...req.body,
        stock: req.body.stock || 0,
      };
      products.push(product);
      await invalidate('/products', '/products?page=1&limit=10');
      res.status(201).json(product);
    } catch (err) { next(err); }
  }
);

// ── PUT /products/:id ────────────────────────────────────────────────────────
router.put('/:id',
  authMiddleware, adminOnly,
  param('id').isInt({ min: 1 }).toInt(),
  body('name').optional().isString().isLength({ min: 3, max: 150 }).trim().escape(),
  body('price').optional().isFloat({ min: 0 }),
  body('category').optional().isIn(['laptop', 'phone', 'audio', 'tablet', 'other']),
  body('stock').optional().isInt({ min: 0 }),
  async (req, res, next) => {
    try {
      if (!validate(req, res)) return;
      const idx = products.findIndex(p => p.id === req.params.id);
      if (idx === -1) return res.status(404).json({ error: 'Product not found' });
      products[idx] = { ...products[idx], ...req.body };
      await invalidate('/products', `/products/${req.params.id}`);
      res.json(products[idx]);
    } catch (err) { next(err); }
  }
);

// ── DELETE /products/:id ─────────────────────────────────────────────────────
router.delete('/:id',
  authMiddleware, adminOnly,
  param('id').isInt({ min: 1 }).toInt(),
  async (req, res, next) => {
    try {
      if (!validate(req, res)) return;
      const idx = products.findIndex(p => p.id === req.params.id);
      if (idx === -1) return res.status(404).json({ error: 'Product not found' });
      const deleted = products.splice(idx, 1)[0];
      await invalidate('/products', `/products/${req.params.id}`);
      res.json({ message: 'Product deleted', product: deleted });
    } catch (err) { next(err); }
  }
);

// Тестовий хук для скидання БД
router._resetForTests = () => {
  products = [
    { id: 1, name: 'MacBook Pro 14"', price: 89000, category: 'laptop', stock: 12 },
    { id: 2, name: 'iPhone 15 Pro',    price: 52000, category: 'phone',  stock: 30 },
  ];
};

module.exports = router;
