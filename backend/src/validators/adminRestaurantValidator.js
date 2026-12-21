const adminRestaurantActiveValidator = (req) => {
  const errors = []
  if (typeof req.body.isActive !== 'boolean') errors.push('isActive must be a boolean')
  return { isValid: errors.length === 0, errors }
}

module.exports = { adminRestaurantActiveValidator }
