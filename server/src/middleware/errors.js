import { AppError } from '../utils/AppError.js';

export function notFound(req, res) {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Route not found' } });
}

// Express knows this is an error handler because it takes four arguments.
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  if (err instanceof AppError) {
    return res.status(err.status).json({ error: { code: err.code, message: err.message } });
  }
  // Bad JSON or a body that is too large
  if (err.type === 'entity.parse.failed' || err.type === 'entity.too.large') {
    return res
      .status(err.status)
      .json({ error: { code: 'INVALID_INPUT', message: 'The request body is not valid' } });
  }

  console.error(err);
  return res
    .status(500)
    .json({ error: { code: 'SERVER_ERROR', message: 'Something went wrong. Please try again.' } });
}
