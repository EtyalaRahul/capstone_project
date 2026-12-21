const jwt = require('jsonwebtoken')
const env = require('../config/env')

const generateToken = (user) => {
  return jwt.sign(
    {
      userId: user._id,
      role: user.role,
      tokenVersion: user.tokenVersion || 0,
    },
    env.jwtSecret,
    { expiresIn: '7d' },
  )
}

module.exports = generateToken
