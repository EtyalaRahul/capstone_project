const jwt = require('jsonwebtoken')
const env = require('../config/env')
const User = require('../models/User')
const { errorResponse } = require('../utils/response')

const protect = async (req, res, next) => {
  const authHeader = req.headers.authorization

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return errorResponse(res, 'Authorization token missing', [], 401)
  }

  const token = authHeader.split(' ')[1]

  try {
    const decoded = jwt.verify(token, env.jwtSecret)
    const user = await User.findById(decoded.userId)

    if (
      !user
      || !user.isActive
      || (decoded.tokenVersion ?? 0) !== (user.tokenVersion || 0)
    ) {
      return errorResponse(res, 'User not found or inactive', [], 401)
    }

    req.user = {
      _id: user._id,
      role: user.role,
      isApproved: user.isApproved,
      isActive: user.isActive,
      deliveryProfile: user.deliveryProfile,
    }

    return next()
  } catch (error) {
    if (!(error instanceof jwt.JsonWebTokenError)) {
      return next(error)
    }
    return errorResponse(res, 'Invalid or expired token', [], 401)
  }
}

module.exports = {
  protect,
}
