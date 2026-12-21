const crypto = require('node:crypto')
const bcrypt = require('bcryptjs')
const User = require('../models/User')
const ROLES = require('../constants/roles')
const APPROVAL_STATUS = require('../constants/approvalStatus')
const generateToken = require('../utils/generateToken')
const env = require('../config/env')
const { assertPasswordResetEmailConfigured, sendPasswordResetEmail } = require('./emailService')

const passwordResetResponse = {
  message: 'If an account exists for that email, password reset instructions will be sent.',
}

const registerUser = async (payload) => {
  const email = payload.email.toLowerCase()

  const duplicate = await User.findOne({
    $or: [{ email }, { phone: payload.phone }],
  })

  if (duplicate) {
    const error = new Error('Email or phone already exists')
    error.statusCode = 409
    throw error
  }

  const role = payload.role || ROLES.CUSTOMER

  if ([ROLES.ADMIN, ROLES.FOODIE_HUB_TEAM].includes(role)) {
    const error = new Error('Privileged roles cannot be self-registered')
    error.statusCode = 403
    throw error
  }

  const user = await User.create({
    firstName: payload.firstName,
    lastName: payload.lastName,
    email,
    phone: payload.phone,
    password: payload.password,
    role,
    addresses: payload.addresses || [],
    deliveryProfile: role === ROLES.DELIVERY_PARTNER
      ? {
          vehicleType: payload.deliveryProfile?.vehicleType || 'BIKE',
          vehicleNumber: payload.deliveryProfile?.vehicleNumber || '',
          serviceablePincodes: (payload.deliveryProfile?.serviceablePincodes || []).map((pin) => String(pin).trim()),
          isAvailable: false,
        }
      : undefined,
    isApproved: [ROLES.CUSTOMER, ROLES.ADMIN, ROLES.RESTAURANT_OWNER].includes(role)
      ? APPROVAL_STATUS.APPROVED
      : APPROVAL_STATUS.PENDING,
  })

  const token = generateToken(user)

  return {
    token,
    user: user.toSafeObject(),
  }
}

const loginUser = async ({ email, password }) => {
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password')

  if (!user) {
    const error = new Error('Invalid credentials')
    error.statusCode = 401
    throw error
  }

  const isMatch = await user.comparePassword(password)

  if (!isMatch) {
    const error = new Error('Invalid credentials')
    error.statusCode = 401
    throw error
  }

  if (!user.isActive) {
    const error = new Error('Account is inactive')
    error.statusCode = 403
    throw error
  }

  const token = generateToken(user)

  return {
    token,
    user: user.toSafeObject(),
  }
}

const requestPasswordReset = async (email) => {
  assertPasswordResetEmailConfigured()
  const user = await User.findOne({ email: email.toLowerCase() })
  if (!user || !user.isActive) return passwordResetResponse

  const resetToken = crypto.randomBytes(32).toString('hex')
  const tokenHash = crypto.createHash('sha256').update(resetToken).digest('hex')
  user.passwordResetTokenHash = tokenHash
  user.passwordResetExpiresAt = new Date(Date.now() + 15 * 60 * 1000)
  await user.save()

  const resetUrl = new URL('/reset-password', env.frontendUrl)
  resetUrl.searchParams.set('token', resetToken)
  try {
    await sendPasswordResetEmail(user.email, resetUrl.toString())
  } catch (error) {
    await User.updateOne(
      { _id: user._id, passwordResetTokenHash: tokenHash },
      { $unset: { passwordResetTokenHash: 1, passwordResetExpiresAt: 1 } },
    )
    console.error(`Password reset email delivery failed: ${error.message}`)
  }

  return passwordResetResponse
}

const resetPassword = async (token, password) => {
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex')
  const passwordHash = await bcrypt.hash(password, await bcrypt.genSalt(10))
  const user = await User.findOneAndUpdate({
    passwordResetTokenHash: tokenHash,
    passwordResetExpiresAt: { $gt: new Date() },
    isActive: true,
  }, {
    $set: { password: passwordHash },
    $unset: { passwordResetTokenHash: 1, passwordResetExpiresAt: 1 },
    $inc: { tokenVersion: 1 },
  }, {
    new: true,
    runValidators: true,
  })

  if (!user) {
    const error = new Error('Password reset link is invalid or expired')
    error.statusCode = 400
    throw error
  }

  return { message: 'Password reset successfully. You can now sign in.' }
}

const changePassword = async (userId, currentPassword, newPassword) => {
  const user = await User.findById(userId).select('+password')
  if (!user) {
    const error = new Error('User not found')
    error.statusCode = 404
    throw error
  }

  if (!(await user.comparePassword(currentPassword))) {
    const error = new Error('Current password is incorrect')
    error.statusCode = 401
    throw error
  }

  user.password = newPassword
  user.tokenVersion = (user.tokenVersion || 0) + 1
  await user.save()
  return { message: 'Password changed successfully. Sign in again with your new password.' }
}

const getCurrentUser = async (userId) => {
  const user = await User.findById(userId)

  if (!user) {
    const error = new Error('User not found')
    error.statusCode = 404
    throw error
  }

  return user.toSafeObject()
}

const updateProfile = async (userId, payload) => {
  const user = await User.findById(userId)

  if (!user) {
    const error = new Error('User not found')
    error.statusCode = 404
    throw error
  }

  const wasAvailable = user.deliveryProfile?.isAvailable
  const updatable = ['firstName', 'lastName', 'phone', 'profileImage', 'addresses']
  updatable.forEach((field) => {
    if (payload[field] !== undefined) {
      user[field] = payload[field]
    }
  })

  if (payload.deliveryProfile !== undefined) {
    const incoming = payload.deliveryProfile || {}
    if (
      user.role === ROLES.DELIVERY_PARTNER
      && ['vehicleType', 'vehicleNumber', 'serviceablePincodes'].some((field) => incoming[field] !== undefined)
    ) {
      const error = new Error('Vehicle and service area details must be submitted through the delivery application')
      error.statusCode = 409
      throw error
    }
    const nextProfile = {
      ...(user.deliveryProfile?.toObject ? user.deliveryProfile.toObject() : user.deliveryProfile || {}),
    }

    if (incoming.latitude !== undefined) {
      nextProfile.latitude = incoming.latitude
    }
    if (incoming.longitude !== undefined) {
      nextProfile.longitude = incoming.longitude
    }
    if (incoming.isAvailable !== undefined) {
      if (user.role !== ROLES.DELIVERY_PARTNER) {
        const error = new Error('Only delivery partners can update availability')
        error.statusCode = 403
        throw error
      }
      if (incoming.isAvailable && user.isApproved !== APPROVAL_STATUS.APPROVED) {
        const error = new Error('Only approved delivery partners can go available')
        error.statusCode = 403
        throw error
      }
      nextProfile.isAvailable = Boolean(incoming.isAvailable)
    }

    user.deliveryProfile = nextProfile
  }

  if (payload.email && payload.email.toLowerCase() !== user.email) {
    const emailExists = await User.findOne({ email: payload.email.toLowerCase() })
    if (emailExists) {
      const error = new Error('Email already in use')
      error.statusCode = 409
      throw error
    }
    user.email = payload.email.toLowerCase()
  }

  await user.save()

  if (!wasAvailable && user.deliveryProfile?.isAvailable && user.role === ROLES.DELIVERY_PARTNER) {
    const { retryPendingDeliveryAssignments } = require('./orderService')
    await retryPendingDeliveryAssignments(user.deliveryProfile.serviceablePincodes || [])
  }

  return user.toSafeObject()
}

module.exports = {
  registerUser,
  loginUser,
  requestPasswordReset,
  resetPassword,
  changePassword,
  getCurrentUser,
  updateProfile,
}
