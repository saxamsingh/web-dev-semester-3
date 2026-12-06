const { ApiError } = require('./validateProduct');

const notFoundHandler = (req, res, next) => {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
};

const errorHandler = (err, req, res, next) => {
  if (err instanceof ApiError) {
    const payload = { message: err.message };
    if (err.details) payload.errors = err.details;
    return res.status(err.statusCode).json(payload);
  }

  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ message: 'Validation failed', errors });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({ message: `Invalid value for ${err.path}: ${err.value}` });
  }

  if (err.code === 11000) {
    const duplicateField = Object.keys(err.keyValue || {})[0] || 'field';
    return res.status(409).json({
      message: `Duplicate value for ${duplicateField}: ${err.keyValue?.[duplicateField]}`,
    });
  }

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Malformed JSON in request body' });
  }

  console.error('[error]', err);
  return res.status(500).json({ message: 'Internal server error' });
};

module.exports = { notFoundHandler, errorHandler };
