const express = require('express')
const menuController = require('../controllers/menuController')
const { protect } = require('../middleware/authMiddleware')
const { validateUploadedImageSignatures } = require('../middleware/imageSignatureMiddleware')
const authorizeRoles = require('../middleware/roleMiddleware')
const upload = require('../middleware/uploadMiddleware')
const validate = require('../middleware/validationMiddleware')
const ROLES = require('../constants/roles')
const { createFoodValidator, foodIdValidator } = require('../validators/menuValidator')
const { restaurantIdValidator } = require('../validators/restaurantValidator')

const router = express.Router()

router.get('/menu', menuController.searchFoodItems)
router.get('/restaurants/:restaurantId/menu', validate(restaurantIdValidator), menuController.getRestaurantMenu)

router.post(
  '/restaurants/:restaurantId/menu',
  protect,
  authorizeRoles(ROLES.RESTAURANT_OWNER),
  upload.single('image'),
  validateUploadedImageSignatures,
  validate(restaurantIdValidator),
  validate(createFoodValidator),
  menuController.createFoodItem,
)

router.get('/menu/:foodId', validate(foodIdValidator), menuController.getFoodById)

router.patch(
  '/menu/:foodId',
  protect,
  authorizeRoles(ROLES.RESTAURANT_OWNER),
  upload.single('image'),
  validateUploadedImageSignatures,
  validate(foodIdValidator),
  menuController.updateFoodItem,
)

router.delete(
  '/menu/:foodId',
  protect,
  authorizeRoles(ROLES.RESTAURANT_OWNER),
  validate(foodIdValidator),
  menuController.deleteFoodItem,
)

router.patch(
  '/menu/:foodId/availability',
  protect,
  authorizeRoles(ROLES.RESTAURANT_OWNER),
  validate(foodIdValidator),
  menuController.toggleAvailability,
)

module.exports = router
