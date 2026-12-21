const express = require('express')
const deliveryController = require('../controllers/deliveryController')
const { protect } = require('../middleware/authMiddleware')
const authorizeRoles = require('../middleware/roleMiddleware')
const validate = require('../middleware/validationMiddleware')
const ROLES = require('../constants/roles')
const upload = require('../middleware/uploadMiddleware')
const { validateUploadedImageSignatures } = require('../middleware/imageSignatureMiddleware')
const { deliveryApplicationValidator } = require('../validators/authValidator')
const {
  orderIdValidator,
  rejectDeliveryAssignmentValidator,
} = require('../validators/orderValidator')

const router = express.Router()

router.post(
  '/delivery/profile/application',
  protect,
  authorizeRoles(ROLES.DELIVERY_PARTNER),
  upload.fields([
    { name: 'identityDocument', maxCount: 1 },
    { name: 'vehicleDocument', maxCount: 1 },
  ]),
  validateUploadedImageSignatures,
  validate(deliveryApplicationValidator),
  deliveryController.submitDeliveryApplication,
)

router.get('/delivery/orders/available', protect, authorizeRoles(ROLES.DELIVERY_PARTNER), deliveryController.getAvailableOrders)
router.get('/delivery/orders/assigned', protect, authorizeRoles(ROLES.DELIVERY_PARTNER), deliveryController.getAssignedOrders)
router.get('/delivery/dashboard', protect, authorizeRoles(ROLES.DELIVERY_PARTNER), deliveryController.getDeliveryDashboard)

router.patch(
  '/delivery/orders/:orderId/accept',
  protect,
  authorizeRoles(ROLES.DELIVERY_PARTNER),
  validate(orderIdValidator),
  deliveryController.acceptDeliveryOrder,
)
router.patch(
  '/delivery/orders/:orderId/reject',
  protect,
  authorizeRoles(ROLES.DELIVERY_PARTNER),
  validate(orderIdValidator),
  validate(rejectDeliveryAssignmentValidator),
  deliveryController.rejectDeliveryOrder,
)
router.patch(
  '/delivery/orders/:orderId/pickup',
  protect,
  authorizeRoles(ROLES.DELIVERY_PARTNER),
  validate(orderIdValidator),
  deliveryController.pickupDeliveryOrder,
)
router.patch(
  '/delivery/orders/:orderId/out-for-delivery',
  protect,
  authorizeRoles(ROLES.DELIVERY_PARTNER),
  validate(orderIdValidator),
  deliveryController.outForDeliveryOrder,
)
router.patch(
  '/delivery/orders/:orderId/delivered',
  protect,
  authorizeRoles(ROLES.DELIVERY_PARTNER),
  validate(orderIdValidator),
  deliveryController.deliverDeliveryOrder,
)

module.exports = router
