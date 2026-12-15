import { isDuplicateKeyError, formatDuplicateKeyError } from '../utils/dbErrors.js';

export const notFoundHandler = (req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: `Route ${req.method} ${req.originalUrl} not found`,
  });
};

export const errorHandler = (err, req, res, _next) => {
  if (err.type === 'entity.too.large') {
    return res.status(413).json({
      error: 'Payload Too Large',
      message: 'Request body exceeds the allowed size limit.',
    });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({
      error: 'Invalid Identifier',
      message: `Invalid ${err.path || 'ID'} format.`,
    });
  }

  if (err.name === 'ValidationError') {
    const details = Object.values(err.errors || {}).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    return res.status(400).json({
      error: 'Validation Error',
      message: 'One or more fields failed validation.',
      details,
    });
  }

  if (isDuplicateKeyError(err)) {
    const formatted = formatDuplicateKeyError(err);
    return res.status(formatted.statusCode).json({
      error: formatted.error,
      message: formatted.message,
      fields: formatted.fields,
    });
  }

  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return res.status(401).json({
      error: 'Unauthorized',
      message:
        err.name === 'TokenExpiredError'
          ? 'Authentication token has expired.'
          : 'Invalid authentication token.',
    });
  }

  if (err.isOperational) {
    const payload = {
      error: err.message,
      message: err.message,
    };
    if (err.details) {
      payload.details = err.details;
    }
    return res.status(err.statusCode).json(payload);
  }

  console.error('Unhandled server error:', err.name);
  return res.status(500).json({
    error: 'Internal Server Error',
    message: 'An unexpected error occurred.',
  });
};
