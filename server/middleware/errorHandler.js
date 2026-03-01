const errorHandler = (err, req, res, next) => {
  console.error('Error:', err);

  // Default error
  let error = {
    success: false,
    message: err.message || 'Internal server error',
    status: err.status || 500,
  };

  // Validation errors
  if (err.name === 'ValidationError') {
    error.status = 400;
    error.message = 'Validation error';
    error.errors = Object.values(err.errors).map(val => val.message);
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    error.status = 401;
    error.message = 'Invalid token';
  }

  if (err.name === 'TokenExpiredError') {
    error.status = 401;
    error.message = 'Token expired';
    error.code = 'TOKEN_EXPIRED';
  }

  // PostgreSQL errors
  if (err.code === '23505') { // Unique constraint violation
    error.status = 400;
    error.message = 'Email already exists';
  }

  if (err.code === '23502') { // Not null violation
    error.status = 400;
    error.message = 'Required field missing';
  }

  // Rate limiting errors
  if (err.status === 429) {
    error.status = 429;
    error.message = 'Too many requests';
    error.code = 'RATE_LIMIT_EXCEEDED';
  }

  // Don't leak error details in production
  if (process.env.NODE_ENV === 'production' && error.status === 500) {
    error.message = 'Internal server error';
  }

  res.status(error.status).json({
    success: false,
    message: error.message,
    ...(error.errors && { errors: error.errors }),
    ...(error.code && { code: error.code }),
  });
};

module.exports = errorHandler;