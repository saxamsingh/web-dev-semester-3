export function notFound(req, res, next) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';

  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid identifier format for field "${err.path}".`;
  } else if (err.code === 11000) {
    statusCode = 409;
    const duplicateKey = Object.keys(err.keyValue || {})[0] || 'record';
    message = `A record with that ${duplicateKey} already exists.`;
  } else if (err.name === 'ValidationError') {
    statusCode = 422;
    const firstErr = Object.values(err.errors || {})[0];
    message = firstErr?.message || 'Input validation failed.';
  }

  if (process.env.NODE_ENV !== 'test') {
    console.error(`[API Error ${statusCode}] ${req.method} ${req.originalUrl}: ${message}`);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
}
