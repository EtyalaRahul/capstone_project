const asyncHandler = require('../utils/asyncHandler')
const { successResponse } = require('../utils/response')
const orderService = require('../services/orderService')
const ORDER_STATUS = require('../constants/orderStatus')

const createOrder = asyncHandler(async (req, res) => {
  const order = await orderService.createOrder(req.body, req.user)
  return successResponse(res, 'Order created successfully', order, 201)
})

const getMyOrders = asyncHandler(async (req, res) => {
  const result = await orderService.getCustomerOrders(req.user._id, req.query)
  return successResponse(res, 'Customer orders fetched successfully', result.data, 200, result.pagination)
})

const getOrderById = asyncHandler(async (req, res) => {
  const order = await orderService.getOrderByIdForUser(req.params.orderId, req.user)
  return successResponse(res, 'Order fetched successfully', order)
})

const cancelOrder = asyncHandler(async (req, res) => {
  const order = await orderService.cancelOrder(req.params.orderId, req.user)
  return successResponse(res, 'Order cancelled successfully', order)
})

const getRestaurantOrders = asyncHandler(async (req, res) => {
  const result = await orderService.getRestaurantOrders(req.user._id, req.query)
  return successResponse(res, 'Restaurant orders fetched successfully', result.data, 200, result.pagination)
})

const acceptOrder = asyncHandler(async (req, res) => {
  const order = await orderService.updateRestaurantOrderStatus(req.params.orderId, ORDER_STATUS.ACCEPTED, req.user)
  return successResponse(res, 'Order accepted successfully', order)
})

const prepareOrder = asyncHandler(async (req, res) => {
  const order = await orderService.updateRestaurantOrderStatus(req.params.orderId, ORDER_STATUS.PREPARING, req.user)
  return successResponse(res, 'Order moved to preparing successfully', order)
})

const readyOrder = asyncHandler(async (req, res) => {
  const order = await orderService.updateRestaurantOrderStatus(req.params.orderId, ORDER_STATUS.READY_FOR_PICKUP, req.user)
  return successResponse(res, 'Order marked ready for pickup', order)
})

const rejectOrder = asyncHandler(async (req, res) => {
  const order = await orderService.updateRestaurantOrderStatus(req.params.orderId, ORDER_STATUS.REJECTED, req.user)
  return successResponse(res, 'Order rejected successfully', order)
})

const getRestaurantDashboard = asyncHandler(async (req, res) => {
  const data = await orderService.getRestaurantDashboard(req.user._id)
  return successResponse(res, 'Restaurant dashboard fetched successfully', data)
})

module.exports = {
  createOrder,
  getMyOrders,
  getOrderById,
  cancelOrder,
  getRestaurantOrders,
  acceptOrder,
  prepareOrder,
  readyOrder,
  rejectOrder,
  getRestaurantDashboard,
}
