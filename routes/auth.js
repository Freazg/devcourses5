const express = require('express');
const bcrypt  = require('bcryptjs');
const { body, validationResult } = require('express-validator');
const { signToken } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

// In-memory користувачі (у production — БД)
const users = [
  // Демо-адмін: admin@devcourses.ua / Admin123!
  {
    id: 1,
    email: 'admin@devcourses.ua',
    passwordHash: bcrypt.hashSync('Admin123!', 10),
    name: 'DevCourses Admin',
    role: 'admin',
  },
];

const validate = (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({ error: 'Validation failed', details: errors.array() });
    return false;
  }
  return true;
};

/**
 * @swagger
 * /auth/register:
 *   post:
 *     summary: Реєстрація користувача
 *     tags: [Auth]
 */
router.post('/register',
  authLimiter,
  body('email').isEmail().normalizeEmail(),
  body('password').isStrongPassword({ minLength: 8, minLowercase: 1, minUppercase: 1, minNumbers: 1 }),
  body('name').isString().isLength({ min: 2, max: 100 }).trim().escape(),
  async (req, res, next) => {
    try {
      if (!validate(req, res)) return;
      if (users.find(u => u.email === req.body.email))
        return res.status(409).json({ error: 'Email already registered' });

      const user = {
        id: users.length + 1,
        email: req.body.email,
        name:  req.body.name,
        passwordHash: await bcrypt.hash(req.body.password, 10),
        role: 'user',
      };
      users.push(user);

      const token = signToken({ sub: user.id, email: user.email, role: user.role });
      res.status(201).json({ user: { id: user.id, email: user.email, name: user.name, role: user.role }, token });
    } catch (err) { next(err); }
  }
);

/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: Аутентифікація користувача
 *     tags: [Auth]
 */
router.post('/login',
  authLimiter,
  body('email').isEmail().normalizeEmail(),
  body('password').isString().notEmpty(),
  async (req, res, next) => {
    try {
      if (!validate(req, res)) return;

      const user = users.find(u => u.email === req.body.email);
      if (!user) return res.status(401).json({ error: 'Invalid credentials' });

      const valid = await bcrypt.compare(req.body.password, user.passwordHash);
      if (!valid) return res.status(401).json({ error: 'Invalid credentials' });

      const token = signToken({ sub: user.id, email: user.email, role: user.role });
      res.json({ user: { id: user.id, email: user.email, name: user.name, role: user.role }, token });
    } catch (err) { next(err); }
  }
);

module.exports = router;
