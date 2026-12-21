const { errorResponse } = require('../utils/response')

const validate = (validator) => (req, res, next) => {
  const result = validator(req)

  if (!result.isValid) {
    return errorResponse(res, 'Validation failed', result.errors, 422)
  }

  return next()
}

module.exports = validate
