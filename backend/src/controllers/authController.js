const asyncHandler = require('../utils/asyncHandler')
const { successResponse } = require('../utils/response')
const authService = require('../services/authService')
const { uploadBufferToCloudinary } = require('../services/cloudinaryService')

const register = asyncHandler(async (req, res) => {
  const result = await authService.registerUser(req.body)
  return successResponse(res, 'User registered successfully', result, 201)
})

const login = asyncHandler(async (req, res) => {
  const result = await authService.loginUser(req.body)
  return successResponse(res, 'Login successful', result)
})

const requestPasswordReset = asyncHandler(async (req, res) => {
  const result = await authService.requestPasswordReset(req.body.email)
  return successResponse(res, result.message, null)
})

const resetPassword = asyncHandler(async (req, res) => {
  const result = await authService.resetPassword(req.body.token, req.body.password)
  return successResponse(res, result.message, null)
})

const changePassword = asyncHandler(async (req, res) => {
  const result = await authService.changePassword(
    req.user._id,
    req.body.currentPassword,
    req.body.newPassword,
  )
  return successResponse(res, result.message, null)
})

const me = asyncHandler(async (req, res) => {
  const user = await authService.getCurrentUser(req.user._id)
  return successResponse(res, 'Current user fetched successfully', user)
})

const updateProfile = asyncHandler(async (req, res) => {
  const payload = { ...req.body }
  if (typeof payload.deliveryProfile === 'string') {
    try {
      payload.deliveryProfile = JSON.parse(payload.deliveryProfile)
      req.body.deliveryProfile = payload.deliveryProfile
    } catch {
      const error = new Error('deliveryProfile must be valid JSON')
      error.statusCode = 422
      throw error
    }
  }
  if (req.file?.buffer) {
    const upload = await uploadBufferToCloudinary(req.file.buffer, 'profiles')
    payload.profileImage = upload.secure_url
  }

  const user = await authService.updateProfile(req.user._id, payload)
  return successResponse(res, 'Profile updated successfully', user)
})

module.exports = {
  register,
  login,
  requestPasswordReset,
  resetPassword,
  changePassword,
  me,
  updateProfile,
}
