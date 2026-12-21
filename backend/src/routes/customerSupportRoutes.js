const express = require('express')
const customerSupportController = require('../controllers/customerSupportController')
const { protect } = require('../middleware/authMiddleware')
const authorizeRoles = require('../middleware/roleMiddleware')
const validate = require('../middleware/validationMiddleware')
const upload = require('../middleware/uploadMiddleware')
const { validateUploadedImageSignatures } = require('../middleware/imageSignatureMiddleware')
const ROLES = require('../constants/roles')
const {
  validateCustomerSupportChat,
  validateCustomerSupportIssueImage,
} = require('../validators/customerSupportValidator')

const router = express.Router()

router.post(
  '/issues',
  protect,
  authorizeRoles(ROLES.CUSTOMER),
  upload.single('image'),
  validateUploadedImageSignatures,
  validate(validateCustomerSupportIssueImage),
  customerSupportController.uploadIssueImage,
)

router.post(
  '/chat',
  protect,
  authorizeRoles(ROLES.CUSTOMER),
  validate(validateCustomerSupportChat),
  customerSupportController.chat,
)

module.exports = router
