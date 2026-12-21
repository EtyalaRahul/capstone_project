const asyncHandler = require('../utils/asyncHandler')
const { successResponse } = require('../utils/response')
const menuService = require('../services/menuService')
const { uploadBufferToCloudinary } = require('../services/cloudinaryService')

const searchFoodItems = asyncHandler(async (req, res) => {
  const result = await menuService.searchFoodItems(req.query)
  return successResponse(res, 'Food items fetched successfully', result.data, 200, result.pagination)
})

const getRestaurantMenu = asyncHandler(async (req, res) => {
  const result = await menuService.getRestaurantMenu(req.params.restaurantId, req.query, req.user)
  return successResponse(res, 'Menu fetched successfully', result.data, 200, result.pagination)
})

const createFoodItem = asyncHandler(async (req, res) => {
  let imageUrl
  if (req.file?.buffer) {
    const upload = await uploadBufferToCloudinary(req.file.buffer, 'food-items')
    imageUrl = upload.secure_url
  }

  const food = await menuService.createFoodItem(req.params.restaurantId, req.body, req.user, imageUrl)
  return successResponse(res, 'Food item created successfully', food, 201)
})

const getFoodById = asyncHandler(async (req, res) => {
  const food = await menuService.getFoodById(req.params.foodId)
  return successResponse(res, 'Food item fetched successfully', food)
})

const updateFoodItem = asyncHandler(async (req, res) => {
  let imageUrl
  if (req.file?.buffer) {
    const upload = await uploadBufferToCloudinary(req.file.buffer, 'food-items')
    imageUrl = upload.secure_url
  }

  const food = await menuService.updateFoodItem(req.params.foodId, req.body, req.user, imageUrl)
  return successResponse(res, 'Food item updated successfully', food)
})

const deleteFoodItem = asyncHandler(async (req, res) => {
  await menuService.deleteFoodItem(req.params.foodId, req.user)
  return successResponse(res, 'Food item deleted successfully', null)
})

const toggleAvailability = asyncHandler(async (req, res) => {
  const food = await menuService.toggleAvailability(req.params.foodId, req.body.isAvailable, req.user)
  return successResponse(res, 'Food availability updated successfully', food)
})

module.exports = {
  searchFoodItems,
  getRestaurantMenu,
  createFoodItem,
  getFoodById,
  updateFoodItem,
  deleteFoodItem,
  toggleAvailability,
}
