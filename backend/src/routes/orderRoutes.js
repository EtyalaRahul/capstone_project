const express = require('express')
const orderController = require('../controllers/orderController')
const { protect } = require('../middleware/authMiddleware')
const authorizeRoles = require('../middleware/roleMiddleware')
const validate = require('../middleware/validationMiddleware')
const ROLES = require('../constants/roles')
const { createOrderValidator, orderIdValidator } = require('../validators/orderValidator')

const router = express.Router()

router.post(
  '/orders',
  protect,
  authorizeRoles(ROLES.CUSTOMER),
  validate(createOrderValidator),
  orderController.createOrder,
)

router.get('/orders/my-orders', protect, authorizeRoles(ROLES.CUSTOMER), orderController.getMyOrders)
router.get('/orders/:orderId', protect, validate(orderIdValidator), orderController.getOrderById)
router.patch(
  '/orders/:orderId/cancel',
  protect,
  authorizeRoles(ROLES.CUSTOMER),
  validate(orderIdValidator),
  orderController.cancelOrder,
)

router.get('/restaurant/orders', protect, authorizeRoles(ROLES.RESTAURANT_OWNER), orderController.getRestaurantOrders)
router.get('/restaurant/dashboard', protect, authorizeRoles(ROLES.RESTAURANT_OWNER), orderController.getRestaurantDashboard)
router.patch(
  '/restaurant/orders/:orderId/accept',
  protect,
  authorizeRoles(ROLES.RESTAURANT_OWNER),
  validate(orderIdValidator),
  orderController.acceptOrder,
)
router.patch(
  '/restaurant/orders/:orderId/prepare',
  protect,
  authorizeRoles(ROLES.RESTAURANT_OWNER),
  validate(orderIdValidator),
  orderController.prepareOrder,
)
router.patch(
  '/restaurant/orders/:orderId/ready',
  protect,
  authorizeRoles(ROLES.RESTAURANT_OWNER),
  validate(orderIdValidator),
  orderController.readyOrder,
)
router.patch(
  '/restaurant/orders/:orderId/reject',
  protect,
  authorizeRoles(ROLES.RESTAURANT_OWNER),
  validate(orderIdValidator),
  orderController.rejectOrder,
)

module.exports = router
