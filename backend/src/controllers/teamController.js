const asyncHandler = require('../utils/asyncHandler')
const { successResponse } = require('../utils/response')
const restaurantService = require('../services/restaurantService')
const APPROVAL_STATUS = require('../constants/approvalStatus')

const getRestaurantApplications = asyncHandler(async (req, res) => {
  const result = await restaurantService.getTeamApplications(req.query)
  return successResponse(res, 'Restaurant applications fetched successfully', result.data, 200, result.pagination)
})

const approveRestaurant = asyncHandler(async (req, res) => {
  const restaurant = await restaurantService.reviewRestaurant(
    req.params.restaurantId,
    req.user,
    APPROVAL_STATUS.APPROVED,
  )
  return successResponse(res, 'Restaurant approved successfully', restaurant)
})

const rejectRestaurant = asyncHandler(async (req, res) => {
  const restaurant = await restaurantService.reviewRestaurant(
    req.params.restaurantId,
    req.user,
    APPROVAL_STATUS.REJECTED,
    req.body.reason.trim(),
  )
  return successResponse(res, 'Restaurant rejected with a recorded reason', restaurant)
})

module.exports = { getRestaurantApplications, approveRestaurant, rejectRestaurant }
