const express = require('express')
const authController = require('../controllers/authController')
const { protect } = require('../middleware/authMiddleware')
const { authRateLimit } = require('../middleware/rateLimitMiddleware')
const { validateUploadedImageSignatures } = require('../middleware/imageSignatureMiddleware')
const validate = require('../middleware/validationMiddleware')
const upload = require('../middleware/uploadMiddleware')
const {
  registerValidator,
  loginValidator,
  requestPasswordResetValidator,
  resetPasswordValidator,
  changePasswordValidator,
  updateProfileValidator,
} = require('../validators/authValidator')

const router = express.Router()

router.post('/register', authRateLimit, validate(registerValidator), authController.register)
router.post('/login', authRateLimit, validate(loginValidator), authController.login)
router.post(
  '/password/forgot',
  authRateLimit,
  validate(requestPasswordResetValidator),
  authController.requestPasswordReset,
)
router.post(
  '/password/reset',
  authRateLimit,
  validate(resetPasswordValidator),
  authController.resetPassword,
)
router.get('/me', protect, authController.me)
router.patch(
  '/password',
  protect,
  authRateLimit,
  validate(changePasswordValidator),
  authController.changePassword,
)
router.patch(
  '/profile',
  protect,
  upload.single('profileImage'),
  validateUploadedImageSignatures,
  validate(updateProfileValidator),
  authController.updateProfile,
)

module.exports = router
