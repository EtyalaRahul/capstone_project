const express = require('express')
const restaurantController = require('../controllers/restaurantController')
const { protect } = require('../middleware/authMiddleware')
const { validateUploadedImageSignatures } = require('../middleware/imageSignatureMiddleware')
const authorizeRoles = require('../middleware/roleMiddleware')
const upload = require('../middleware/uploadMiddleware')
const validate = require('../middleware/validationMiddleware')
const ROLES = require('../constants/roles')
const {
  createRestaurantValidator,
  updateRestaurantStatusValidator,
  restaurantIdValidator,
} = require('../validators/restaurantValidator')

const router = express.Router()

router.get('/', restaurantController.getRestaurants)
router.get('/me', protect, authorizeRoles(ROLES.RESTAURANT_OWNER), restaurantController.getMyRestaurant)
router.get('/:restaurantId', validate(restaurantIdValidator), restaurantController.getRestaurantById)

router.post(
  '/',
  protect,
  authorizeRoles(ROLES.RESTAURANT_OWNER, ROLES.ADMIN),
  upload.single('image'),
  validateUploadedImageSignatures,
  validate(createRestaurantValidator),
  restaurantController.createRestaurant,
)

router.patch(
  '/:restaurantId',
  protect,
  authorizeRoles(ROLES.RESTAURANT_OWNER, ROLES.ADMIN),
  upload.single('image'),
  validateUploadedImageSignatures,
  validate(restaurantIdValidator),
  restaurantController.updateRestaurant,
)

router.delete(
  '/:restaurantId',
  protect,
  authorizeRoles(ROLES.RESTAURANT_OWNER, ROLES.ADMIN),
  validate(restaurantIdValidator),
  restaurantController.deleteRestaurant,
)

router.patch(
  '/:restaurantId/status',
  protect,
  authorizeRoles(ROLES.ADMIN),
  validate(restaurantIdValidator),
  validate(updateRestaurantStatusValidator),
  restaurantController.updateRestaurantStatus,
)

module.exports = router
