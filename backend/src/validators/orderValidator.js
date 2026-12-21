const mongoose = require('mongoose')

const createOrderValidator = (req) => {
  const errors = []
  const { restaurantId, items, deliveryAddress, paymentMethod } = req.body

  if (!restaurantId || !mongoose.Types.ObjectId.isValid(restaurantId)) {
    errors.push('valid restaurantId is required')
  }

  if (!Array.isArray(items) || items.length === 0) {
    errors.push('items must be a non-empty array')
  } else {
    items.forEach((item, index) => {
      if (!item.foodItem || !mongoose.Types.ObjectId.isValid(item.foodItem)) {
        errors.push(`items[${index}].foodItem must be a valid id`)
      }
      if (!Number.isInteger(item.quantity) || item.quantity < 1) {
        errors.push(`items[${index}].quantity must be an integer >= 1`)
      }
    })
  }

  if (!deliveryAddress || typeof deliveryAddress !== 'object') {
    errors.push('deliveryAddress is required')
  } else {
    const required = ['label', 'street', 'city', 'state', 'postalCode']
    required.forEach((field) => {
      if (!deliveryAddress[field]) errors.push(`deliveryAddress.${field} is required`)
    })
    if (
      deliveryAddress.postalCode !== undefined
      && !/^[0-9]{6}$/.test(String(deliveryAddress.postalCode).trim())
    ) {
      errors.push('deliveryAddress.postalCode must be a 6-digit PIN code')
    }
  }

  if (!['COD', 'UPI', 'ONLINE'].includes(paymentMethod)) {
    errors.push('paymentMethod must be COD, UPI, or ONLINE')
  }

  return { isValid: errors.length === 0, errors }
}

const orderIdValidator = (req) => {
  const errors = []
  if (!mongoose.Types.ObjectId.isValid(req.params.orderId)) {
    errors.push('invalid orderId')
  }
  return { isValid: errors.length === 0, errors }
}

const rejectDeliveryAssignmentValidator = (req) => {
  const errors = []
  if (req.body.reason !== undefined) {
    if (typeof req.body.reason !== 'string' || req.body.reason.trim().length > 500) {
      errors.push('reason must be a string of at most 500 characters')
    }
  }
  return { isValid: errors.length === 0, errors }
}

module.exports = {
  createOrderValidator,
  orderIdValidator,
  rejectDeliveryAssignmentValidator,
}
