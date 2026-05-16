const jwt = require('jsonwebtoken');

const SECRET = process.env.JWT_SECRET || 'devcourses_secret_2026';

const authMiddleware = (req, res, next) => {
  const header = req.headers.authorization || '';
  const token  = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) return res.status(401).json({ error: 'Authorization token required' });

  try {
    req.user = jwt.verify(token, SECRET);
    next();
  } catch (err) {
    const code = err.name === 'TokenExpiredError' ? 'TOKEN_EXPIRED' : 'INVALID_TOKEN';
    res.status(401).json({ error: 'Invalid token', code });
  }
};

const adminOnly = (req, res, next) => {
  if (req.user?.role !== 'admin') return res.status(403).json({ error: 'Admin role required' });
  next();
};

const signToken = (payload, expiresIn = process.env.JWT_EXPIRES_IN || '1h') =>
  jwt.sign(payload, SECRET, { expiresIn });

module.exports = { authMiddleware, adminOnly, signToken };
