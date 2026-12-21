const successResponse = (res, message, data = null, statusCode = 200, pagination = null) => {
  const payload = {
    success: true,
    message,
    data,
  }

  if (pagination) {
    payload.pagination = pagination
  }

  return res.status(statusCode).json(payload)
}

const errorResponse = (res, message, errors = [], statusCode = 400) => {
  return res.status(statusCode).json({
    success: false,
    message,
    errors,
  })
}

module.exports = {
  successResponse,
  errorResponse,
}
