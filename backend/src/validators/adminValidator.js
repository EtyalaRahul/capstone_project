const mongoose = require('mongoose')

const userIdValidator = (req) => {
  const errors = []
  if (!mongoose.Types.ObjectId.isValid(req.params.userId)) errors.push('invalid userId')
  return { isValid: errors.length === 0, errors }
}

const deliveryPartnerRejectionValidator = (req) => {
  const errors = []
  if (typeof req.body.reason !== 'string' || !req.body.reason.trim()) {
    errors.push('reason is required')
  } else if (req.body.reason.trim().length > 2000) {
    errors.push('reason must be at most 2000 characters')
  }
  return { isValid: errors.length === 0, errors }
}

module.exports = { userIdValidator, deliveryPartnerRejectionValidator }
