const express = require('express')
const refundController = require('../controllers/refundController')
const teamController = require('../controllers/teamController')
const { protect } = require('../middleware/authMiddleware')
const authorizeRoles = require('../middleware/roleMiddleware')
const validate = require('../middleware/validationMiddleware')
const upload = require('../middleware/uploadMiddleware')
const { aiRateLimit } = require('../middleware/rateLimitMiddleware')
const { validateUploadedImageSignatures } = require('../middleware/imageSignatureMiddleware')
const ROLES = require('../constants/roles')
const {
  createClaimValidator,
  claimIdValidator,
  evidenceValidator,
} = require('../validators/refundValidator')
const { restaurantIdValidator } = require('../validators/restaurantValidator')
const { restaurantRejectionValidator } = require('../validators/teamValidator')

const router = express.Router()

router.use(protect)
router.post(
  '/',
  authorizeRoles(ROLES.CUSTOMER),
  aiRateLimit,
  validate(createClaimValidator),
  refundController.createClaim,
)
router.get('/my-claims', authorizeRoles(ROLES.CUSTOMER), refundController.getMyClaims)
router.get('/:claimId', authorizeRoles(ROLES.CUSTOMER), validate(claimIdValidator), refundController.getMyClaim)
router.post(
  '/:claimId/evidence',
  authorizeRoles(ROLES.CUSTOMER),
  aiRateLimit,
  validate(claimIdValidator),
  upload.array('evidence', 3),
  validateUploadedImageSignatures,
  validate(evidenceValidator),
  refundController.uploadEvidence,
)

const teamRouter = express.Router()
teamRouter.use(protect, authorizeRoles(ROLES.FOODIE_HUB_TEAM))
teamRouter.get('/restaurants', teamController.getRestaurantApplications)
teamRouter.patch(
  '/restaurants/:restaurantId/approve',
  validate(restaurantIdValidator),
  teamController.approveRestaurant,
)
teamRouter.patch(
  '/restaurants/:restaurantId/reject',
  validate(restaurantIdValidator),
  validate(restaurantRejectionValidator),
  teamController.rejectRestaurant,
)
module.exports = { customerRefundRoutes: router, teamRefundRoutes: teamRouter }
