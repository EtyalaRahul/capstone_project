const asyncHandler = require('../utils/asyncHandler')
const { successResponse } = require('../utils/response')
const restaurantService = require('../services/restaurantService')
const { uploadBufferToCloudinary } = require('../services/cloudinaryService')

const getRestaurants = asyncHandler(async (req, res) => {
  const result = await restaurantService.getRestaurants(req.query, req.user)
  return successResponse(res, 'Restaurants fetched successfully', result.data, 200, result.pagination)
})

const getRestaurantById = asyncHandler(async (req, res) => {
  const restaurant = await restaurantService.getRestaurantById(req.params.restaurantId, req.user)
  return successResponse(res, 'Restaurant fetched successfully', restaurant)
})

const getMyRestaurant = asyncHandler(async (req, res) => {
  const restaurant = await restaurantService.getOwnerRestaurant(req.user._id)
  return successResponse(res, 'Owner restaurant fetched successfully', restaurant)
})

const createRestaurant = asyncHandler(async (req, res) => {
  let imageUrl
  if (req.file?.buffer) {
    const upload = await uploadBufferToCloudinary(req.file.buffer, 'restaurants')
    imageUrl = upload.secure_url
  }

  const restaurant = await restaurantService.createRestaurant(req.body, req.user._id, imageUrl)
  return successResponse(res, 'Restaurant created successfully', restaurant, 201)
})

const updateRestaurant = asyncHandler(async (req, res) => {
  let imageUrl
  if (req.file?.buffer) {
    const upload = await uploadBufferToCloudinary(req.file.buffer, 'restaurants')
    imageUrl = upload.secure_url
  }

  const restaurant = await restaurantService.updateRestaurant(
    req.params.restaurantId,
    req.body,
    req.user,
    imageUrl,
  )

  return successResponse(res, 'Restaurant updated successfully', restaurant)
})

const deleteRestaurant = asyncHandler(async (req, res) => {
  await restaurantService.deleteRestaurant(req.params.restaurantId, req.user)
  return successResponse(res, 'Restaurant deleted successfully', null)
})

const updateRestaurantStatus = asyncHandler(async (req, res) => {
  const restaurant = await restaurantService.updateRestaurantStatus(req.params.restaurantId, req.body, req.user)
  return successResponse(res, 'Restaurant status updated successfully', restaurant)
})

module.exports = {
  getRestaurants,
  getRestaurantById,
  getMyRestaurant,
  createRestaurant,
  updateRestaurant,
  deleteRestaurant,
  updateRestaurantStatus,
}
