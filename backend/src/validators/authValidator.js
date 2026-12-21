const ROLES = require('../constants/roles')

const isEmail = (email) => /[^\s@]+@[^\s@]+\.[^\s@]+/.test(email)
const isPhone = (phone) => /^[0-9]{10,15}$/.test(phone)

const registerValidator = (req) => {
  const errors = []
  const { firstName, lastName, email, phone, password, role } = req.body

  if (!firstName) errors.push('firstName is required')
  if (!lastName) errors.push('lastName is required')
  if (!email) errors.push('email is required')
  if (!phone) errors.push('phone is required')
  if (!password) errors.push('password is required')

  if (email && !isEmail(email)) errors.push('invalid email format')
  if (phone && !isPhone(phone)) errors.push('invalid phone format')
  if (password && password.length < 8) errors.push('password must be at least 8 characters')
  if (role && !Object.values(ROLES).includes(role)) errors.push('invalid role')
  if ([ROLES.ADMIN, ROLES.FOODIE_HUB_TEAM].includes(role)) {
    errors.push('privileged roles cannot be self-registered')
  }
  if (role === ROLES.DELIVERY_PARTNER) {
    const deliveryProfile = req.body.deliveryProfile
    if (!deliveryProfile?.vehicleType) errors.push('deliveryProfile.vehicleType is required')
    if (!deliveryProfile?.vehicleNumber) errors.push('deliveryProfile.vehicleNumber is required')
    if (!Array.isArray(deliveryProfile?.serviceablePincodes) || !deliveryProfile.serviceablePincodes.length) {
      errors.push('deliveryProfile.serviceablePincodes must contain at least one pincode')
    } else {
      deliveryProfile.serviceablePincodes.forEach((pin, index) => {
        if (!/^[0-9]{6}$/.test(String(pin || '').trim())) {
          errors.push(`deliveryProfile.serviceablePincodes[${index}] must be a 6-digit PIN code`)
        }
      })
    }
  }

  return { isValid: errors.length === 0, errors }
}

const loginValidator = (req) => {
  const errors = []
  const { email, password } = req.body

  if (!email) errors.push('email is required')
  if (!password) errors.push('password is required')
  if (email && !isEmail(email)) errors.push('invalid email format')

  return { isValid: errors.length === 0, errors }
}

const requestPasswordResetValidator = (req) => {
  const errors = []
  if (!req.body.email || !isEmail(req.body.email)) errors.push('valid email is required')
  return { isValid: errors.length === 0, errors }
}

const resetPasswordValidator = (req) => {
  const errors = []
  if (!/^[a-f0-9]{64}$/i.test(req.body.token || '')) errors.push('valid reset token is required')
  if (!req.body.password || req.body.password.length < 8) {
    errors.push('password must be at least 8 characters')
  }
  return { isValid: errors.length === 0, errors }
}

const changePasswordValidator = (req) => {
  const errors = []
  if (!req.body.currentPassword) errors.push('currentPassword is required')
  if (!req.body.newPassword || req.body.newPassword.length < 8) {
    errors.push('newPassword must be at least 8 characters')
  }
  if (req.body.currentPassword && req.body.currentPassword === req.body.newPassword) {
    errors.push('newPassword must differ from currentPassword')
  }
  return { isValid: errors.length === 0, errors }
}

const deliveryApplicationValidator = (req) => {
  const errors = []
  const vehicleTypes = ['BIKE', 'SCOOTER', 'BICYCLE', 'CAR']
  if (!vehicleTypes.includes(req.body.vehicleType)) errors.push('valid vehicleType is required')
  if (!req.body.vehicleNumber || req.body.vehicleNumber.trim().length > 30) {
    errors.push('vehicleNumber is required and must be at most 30 characters')
  }
  const pincodes = String(req.body.serviceablePincodes || '')
    .split(',')
    .map((pin) => pin.trim())
    .filter(Boolean)
  if (!pincodes.length || pincodes.some((pin) => !/^[0-9]{6}$/.test(pin))) {
    errors.push('serviceablePincodes must be comma-separated 6-digit PIN codes')
  }
  if (pincodes.length > 20) errors.push('serviceablePincodes cannot contain more than 20 PIN codes')
  if (!req.files?.identityDocument?.length) errors.push('identityDocument image is required')
  if (!req.files?.vehicleDocument?.length) errors.push('vehicleDocument image is required')
  return { isValid: errors.length === 0, errors }
}

const updateProfileValidator = (req) => {
  const errors = []
  const { email, phone } = req.body
  let { deliveryProfile } = req.body

  if (typeof deliveryProfile === 'string') {
    try {
      deliveryProfile = JSON.parse(deliveryProfile)
      req.body.deliveryProfile = deliveryProfile
    } catch {
      errors.push('deliveryProfile must be valid JSON')
    }
  }

  if (email && !isEmail(email)) errors.push('invalid email format')
  if (phone && !isPhone(phone)) errors.push('invalid phone format')

  if (deliveryProfile !== undefined) {
    if (typeof deliveryProfile !== 'object' || Array.isArray(deliveryProfile)) {
      errors.push('deliveryProfile must be an object')
    } else {
      const allowedVehicleTypes = ['BIKE', 'SCOOTER', 'BICYCLE', 'CAR']
      if (
        deliveryProfile.vehicleType !== undefined
        && !allowedVehicleTypes.includes(deliveryProfile.vehicleType)
      ) {
        errors.push('deliveryProfile.vehicleType is invalid')
      }

      if (deliveryProfile.serviceablePincodes !== undefined) {
        if (!Array.isArray(deliveryProfile.serviceablePincodes)) {
          errors.push('deliveryProfile.serviceablePincodes must be an array')
        } else {
          deliveryProfile.serviceablePincodes.forEach((pin, index) => {
            if (!/^[0-9]{6}$/.test(String(pin || '').trim())) {
              errors.push(`deliveryProfile.serviceablePincodes[${index}] must be a 6-digit PIN code`)
            }
          })
        }
      }
    }
  }

  return { isValid: errors.length === 0, errors }
}

module.exports = {
  registerValidator,
  loginValidator,
  requestPasswordResetValidator,
  resetPasswordValidator,
  changePasswordValidator,
  deliveryApplicationValidator,
  updateProfileValidator,
}
