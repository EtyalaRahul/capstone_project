const { errorResponse } = require('../utils/response')

const notFoundHandler = (req, res) => {
  return errorResponse(res, `Route not found: ${req.originalUrl}`, [], 404)
}

const errorHandler = (err, req, res, next) => {
  const isProd = process.env.NODE_ENV === 'production'

  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map((error) => error.message)
    return errorResponse(res, 'Validation error', errors, 400)
  }

  if (err.code === 11000) {
    const duplicateField = Object.keys(err.keyValue || {})[0] || 'field'
    return errorResponse(res, `${duplicateField} already exists`, [], 409)
  }

  if (err.name === 'CastError') {
    return errorResponse(res, 'Invalid resource identifier', [], 400)
  }

  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return errorResponse(res, 'Invalid or expired token', [], 401)
  }

  if (err.name === 'MulterError') {
    return errorResponse(res, `Upload error: ${err.message}`, [], 400)
  }

  if (err.http_code && err.message) {
    return errorResponse(res, `Cloudinary error: ${err.message}`, [], 502)
  }

  const statusCode = err.statusCode || 500
  const message = err.message || 'Internal server error'

  if (!isProd) {
    console.error(err)
  }

  return errorResponse(res, message, isProd ? [] : [err.stack], statusCode)
}

module.exports = {
  notFoundHandler,
  errorHandler,
}
