const restaurantRejectionValidator = (req) => {
  const errors = []
  if (typeof req.body.reason !== 'string' || !req.body.reason.trim() || req.body.reason.length > 2000) {
    errors.push('reason must be a non-empty string of at most 2000 characters')
  }
  return { isValid: errors.length === 0, errors }
}

module.exports = { restaurantRejectionValidator }
