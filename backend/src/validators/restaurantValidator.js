const mongoose = require('mongoose')
const APPROVAL_STATUS = require('../constants/approvalStatus')

const createRestaurantValidator = (req) => {
  const errors = []
  const { name, phone } = req.body

  let { address, cuisineTypes } = req.body
  if (typeof address === 'string') {
    try {
      address = JSON.parse(address)
      req.body.address = address
    } catch {
      errors.push('address must be a valid object')
    }
  }

  if (typeof cuisineTypes === 'string') {
    try {
      cuisineTypes = JSON.parse(cuisineTypes)
      req.body.cuisineTypes = cuisineTypes
    } catch {
      errors.push('cuisineTypes must be a valid array')
    }
  }

  if (!name) errors.push('name is required')
  if (!phone) errors.push('phone is required')
  if (!address || typeof address !== 'object') errors.push('address is required')
  if (!Array.isArray(cuisineTypes) || cuisineTypes.length === 0) {
    errors.push('cuisineTypes must be a non-empty array')
  }

  if (address) {
    if (!address.street) errors.push('address.street is required')
    if (!address.city) errors.push('address.city is required')
    if (!address.state) errors.push('address.state is required')
    if (!address.postalCode) errors.push('address.postalCode is required')
    if (address.postalCode && !/^[0-9]{6}$/.test(String(address.postalCode).trim())) {
      errors.push('address.postalCode must be a 6-digit PIN code')
    }
  }

  return { isValid: errors.length === 0, errors }
}

const updateRestaurantStatusValidator = (req) => {
  const errors = []
  const { isOpen, isActive, approvalStatus } = req.body

  if (
    typeof isOpen === 'undefined'
    && typeof isActive === 'undefined'
    && typeof approvalStatus === 'undefined'
  ) {
    errors.push('at least one of isOpen, isActive, or approvalStatus is required')
  }
  if (isOpen !== undefined && typeof isOpen !== 'boolean') errors.push('isOpen must be a boolean')
  if (isActive !== undefined && typeof isActive !== 'boolean') errors.push('isActive must be a boolean')

  if (
    approvalStatus !== undefined
    && ![APPROVAL_STATUS.APPROVED, APPROVAL_STATUS.REJECTED].includes(approvalStatus)
  ) {
    errors.push('approvalStatus must be APPROVED or REJECTED')
  }
  if (approvalStatus === APPROVAL_STATUS.REJECTED && !req.body.rejectionReason?.trim()) {
    errors.push('rejectionReason is required when rejecting a restaurant')
  }

  return { isValid: errors.length === 0, errors }
}

const restaurantIdValidator = (req) => {
  const errors = []

  if (!mongoose.Types.ObjectId.isValid(req.params.restaurantId)) {
    errors.push('invalid restaurantId')
  }

  return { isValid: errors.length === 0, errors }
}

module.exports = {
  createRestaurantValidator,
  updateRestaurantStatusValidator,
  restaurantIdValidator,
}
