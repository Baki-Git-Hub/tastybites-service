function errorHandler(error, _request, response, _next) {
  if (error.status) {
    return response.status(error.status).json({
      error: error.message,
    });
  }

  if (error.name === 'ValidationError') {
    const details = Object.values(error.errors).map((item) => item.message);
    return response.status(400).json({
      error: 'Validation failed',
      details,
    });
  }

  if (error.name === 'CastError') {
    return response.status(400).json({
      error: 'Invalid identifier',
    });
  }

  if (error.code === 11000) {
    return response.status(409).json({
      error: 'A record with that value already exists',
    });
  }

  console.error(error);
  return response.status(500).json({
    error: 'Internal server error',
  });
}

module.exports = errorHandler;
