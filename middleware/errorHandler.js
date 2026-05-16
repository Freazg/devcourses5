/**
 * Централізована обробка помилок.
 * Уніфікує формат відповіді: { error, code?, details? }.
 */
const errorHandler = (err, req, res, next) => {
  const status = err.status || 500;
  const body   = { error: err.message || 'Internal Server Error' };
  if (err.code)    body.code    = err.code;
  if (err.details) body.details = err.details;

  // Логування у консоль (у production — у Winston)
  if (status >= 500) console.error('[error]', err);

  res.status(status).json(body);
};

const notFound = (req, res) => {
  res.status(404).json({ error: `Route ${req.method} ${req.originalUrl} not found` });
};

module.exports = { errorHandler, notFound };
