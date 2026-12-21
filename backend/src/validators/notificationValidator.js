const mongoose = require('mongoose')

const notificationIdValidator = (req) => {
  const errors = []
  if (!mongoose.Types.ObjectId.isValid(req.params.notificationId)) {
    errors.push('invalid notificationId')
  }
  return { isValid: errors.length === 0, errors }
}

module.exports = { notificationIdValidator }
