const express = require('express')
const adminController = require('../controllers/adminController')
const refundController = require('../controllers/refundController')
const { protect } = require('../middleware/authMiddleware')
const authorizeRoles = require('../middleware/roleMiddleware')
const ROLES = require('../constants/roles')
const validate = require('../middleware/validationMiddleware')
const {
  claimIdValidator,
  createTeamMemberValidator,
  decisionValidator,
} = require('../validators/refundValidator')
const { restaurantIdValidator } = require('../validators/restaurantValidator')
const { userIdValidator, deliveryPartnerRejectionValidator } = require('../validators/adminValidator')
const { adminRestaurantActiveValidator } = require('../validators/adminRestaurantValidator')
const { restaurantRejectionValidator } = require('../validators/teamValidator')

const router = express.Router()

router.use(protect, authorizeRoles(ROLES.ADMIN))

router.get('/dashboard', adminController.adminDashboard)
router.post('/team-members', validate(createTeamMemberValidator), adminController.createTeamMember)
router.get('/users', adminController.getUsers)
router.get('/restaurants', adminController.getRestaurants)
router.get('/delivery-partners', adminController.getDeliveryPartners)
router.get('/orders', adminController.getOrders)
router.get('/transactions', adminController.getTransactions)
router.get('/audit-logs', adminController.getAuditTrail)
router.get('/refunds/dashboard', refundController.getTeamDashboard)
router.get('/refunds', refundController.getTeamClaims)
router.patch(
  '/refunds/:claimId/decision',
  validate(claimIdValidator),
  validate(decisionValidator),
  refundController.decideClaim,
)

router.patch('/restaurants/:restaurantId/approve', validate(restaurantIdValidator), adminController.approveRestaurant)
router.patch(
  '/restaurants/:restaurantId/reject',
  validate(restaurantIdValidator),
  validate(restaurantRejectionValidator),
  adminController.rejectRestaurant,
)
router.patch(
  '/restaurants/:restaurantId/status',
  validate(restaurantIdValidator),
  validate(adminRestaurantActiveValidator),
  adminController.setRestaurantActive,
)
router.patch(
  '/delivery-partners/:userId/approve',
  validate(userIdValidator),
  adminController.approveDeliveryPartner,
)
router.patch(
  '/delivery-partners/:userId/reject',
  validate(userIdValidator),
  validate(deliveryPartnerRejectionValidator),
  adminController.rejectDeliveryPartner,
)
router.patch('/users/:userId/status', validate(userIdValidator), adminController.updateUserStatus)

module.exports = router
