const asyncHandler = require('../utils/asyncHandler')
const { successResponse } = require('../utils/response')
const orderService = require('../services/orderService')
const ORDER_STATUS = require('../constants/orderStatus')
const deliveryApplicationService = require('../services/deliveryApplicationService')

const getAvailableOrders = asyncHandler(async (req, res) => {
  const result = await orderService.getDeliveryAvailableOrders(req.query, req.user)
  return successResponse(res, 'Available orders fetched successfully', result.data, 200, result.pagination)
})

const getAssignedOrders = asyncHandler(async (req, res) => {
  const result = await orderService.getDeliveryAssignedOrders(req.user._id, req.query)
  return successResponse(res, 'Assigned orders fetched successfully', result.data, 200, result.pagination)
})

const acceptDeliveryOrder = asyncHandler(async (req, res) => {
  const order = await orderService.deliveryAcceptOrder(req.params.orderId, req.user)
  return successResponse(res, 'Order accepted for delivery', order)
})

const rejectDeliveryOrder = asyncHandler(async (req, res) => {
  const order = await orderService.rejectDeliveryAssignment(req.params.orderId, req.user, req.body.reason)
  return successResponse(res, 'Delivery assignment rejected and reassignment attempted', order)
})

const pickupDeliveryOrder = asyncHandler(async (req, res) => {
  const order = await orderService.updateDeliveryOrderStatus(req.params.orderId, ORDER_STATUS.PICKED_UP, req.user)
  return successResponse(res, 'Order picked up successfully', order)
})

const outForDeliveryOrder = asyncHandler(async (req, res) => {
  const order = await orderService.updateDeliveryOrderStatus(
    req.params.orderId,
    ORDER_STATUS.OUT_FOR_DELIVERY,
    req.user,
  )
  return successResponse(res, 'Order marked out for delivery successfully', order)
})

const deliverDeliveryOrder = asyncHandler(async (req, res) => {
  const order = await orderService.updateDeliveryOrderStatus(req.params.orderId, ORDER_STATUS.DELIVERED, req.user)
  return successResponse(res, 'Order delivered successfully', order)
})

const getDeliveryDashboard = asyncHandler(async (req, res) => {
  const data = await orderService.getDeliveryDashboard(req.user._id)
  return successResponse(res, 'Delivery dashboard fetched successfully', data)
})

const submitDeliveryApplication = asyncHandler(async (req, res) => {
  const user = await deliveryApplicationService.submitApplication(req.user._id, req.body, req.files)
  return successResponse(res, 'Delivery partner application submitted for review', user)
})

module.exports = {
  getAvailableOrders,
  getAssignedOrders,
  acceptDeliveryOrder,
  rejectDeliveryOrder,
  pickupDeliveryOrder,
  outForDeliveryOrder,
  deliverDeliveryOrder,
  getDeliveryDashboard,
  submitDeliveryApplication,
}
