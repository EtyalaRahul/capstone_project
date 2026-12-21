const asyncHandler = require('../utils/asyncHandler')
const { successResponse } = require('../utils/response')
const orderService = require('../services/orderService')
const restaurantService = require('../services/restaurantService')
const Restaurant = require('../models/Restaurant')
const User = require('../models/User')
const APPROVAL_STATUS = require('../constants/approvalStatus')
const deliveryApplicationService = require('../services/deliveryApplicationService')
const { recordAuditEvent, getAuditLogs } = require('../services/auditService')

const parseBoolean = (value) => {
  if (typeof value === 'boolean') return value
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase()
    if (normalized === 'true') return true
    if (normalized === 'false') return false
  }
  return Boolean(value)
}
const ROLES = require('../constants/roles')

const buildPagination = (page, limit, total) => ({
  page,
  limit,
  total,
  totalPages: Math.ceil(total / limit),
})

const adminDashboard = asyncHandler(async (req, res) => {
  const data = await orderService.getAdminDashboard()
  return successResponse(res, 'Admin dashboard fetched successfully', data)
})

const createTeamMember = asyncHandler(async (req, res) => {
  const email = req.body.email.toLowerCase()
  const duplicate = await User.findOne({ $or: [{ email }, { phone: req.body.phone }] })
  if (duplicate) {
    const error = new Error('Email or phone already exists')
    error.statusCode = 409
    throw error
  }
  const user = await User.create({
    ...req.body,
    email,
    role: ROLES.FOODIE_HUB_TEAM,
    isActive: true,
    isApproved: APPROVAL_STATUS.APPROVED,
  })
  await recordAuditEvent({
    actor: req.user._id,
    action: 'TEAM_MEMBER_CREATED',
    entityType: 'USER',
    entityId: user._id,
    details: { role: user.role },
  })
  return successResponse(res, 'Foodie Hub team member created successfully', user.toSafeObject(), 201)
})

const getUsers = asyncHandler(async (req, res) => {
  const safePage = Number(req.query.page) > 0 ? Number(req.query.page) : 1
  const safeLimit = Number(req.query.limit) > 0 ? Number(req.query.limit) : 10
  const skip = (safePage - 1) * safeLimit

  const filter = {}
  if (req.query.role) {
    filter.role = req.query.role
  }
  if (req.query.search) {
    filter.$or = [
      { firstName: { $regex: req.query.search, $options: 'i' } },
      { lastName: { $regex: req.query.search, $options: 'i' } },
      { email: { $regex: req.query.search, $options: 'i' } },
      { phone: { $regex: req.query.search, $options: 'i' } },
    ]
  }

  const [data, total] = await Promise.all([
    User.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit),
    User.countDocuments(filter),
  ])

  return successResponse(
    res,
    'Users fetched successfully',
    data.map((user) => user.toSafeObject()),
    200,
    buildPagination(safePage, safeLimit, total),
  )
})

const getRestaurants = asyncHandler(async (req, res) => {
  const safePage = Number(req.query.page) > 0 ? Number(req.query.page) : 1
  const safeLimit = Number(req.query.limit) > 0 ? Number(req.query.limit) : 10
  const skip = (safePage - 1) * safeLimit

  const filter = {}
  if (req.query.search) {
    filter.$or = [
      { name: { $regex: req.query.search, $options: 'i' } },
      { description: { $regex: req.query.search, $options: 'i' } },
    ]
  }
  if (req.query.approvalStatus) {
    filter.approvalStatus = req.query.approvalStatus
  }

  const [data, total] = await Promise.all([
    Restaurant.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .populate('owner', 'firstName lastName email phone'),
    Restaurant.countDocuments(filter),
  ])

  return successResponse(
    res,
    'Restaurants fetched successfully',
    data,
    200,
    buildPagination(safePage, safeLimit, total),
  )
})

const getDeliveryPartners = asyncHandler(async (req, res) => {
  const safePage = Number(req.query.page) > 0 ? Number(req.query.page) : 1
  const safeLimit = Number(req.query.limit) > 0 ? Number(req.query.limit) : 10
  const skip = (safePage - 1) * safeLimit

  const filter = { role: ROLES.DELIVERY_PARTNER }
  if (req.query.search) {
    filter.$or = [
      { firstName: { $regex: req.query.search, $options: 'i' } },
      { lastName: { $regex: req.query.search, $options: 'i' } },
      { email: { $regex: req.query.search, $options: 'i' } },
      { phone: { $regex: req.query.search, $options: 'i' } },
    ]
  }
  if (req.query.approvalStatus) {
    filter.isApproved = req.query.approvalStatus
  }

  const [data, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(safeLimit),
    User.countDocuments(filter),
  ])

  return successResponse(
    res,
    'Delivery partners fetched successfully',
    data.map((user) => deliveryApplicationService.getAdminApplication(user)),
    200,
    buildPagination(safePage, safeLimit, total),
  )
})

const getOrders = asyncHandler(async (req, res) => {
  const result = await orderService.getAdminOrders(req.query)
  return successResponse(res, 'Orders fetched successfully', result.data, 200, result.pagination)
})

const getTransactions = asyncHandler(async (req, res) => {
  const result = await orderService.getAdminTransactions(req.query)
  return successResponse(res, 'Transactions fetched successfully', result.data, 200, result.pagination)
})

const setRestaurantActive = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findById(req.params.restaurantId)
  if (!restaurant) {
    const error = new Error('Restaurant not found')
    error.statusCode = 404
    throw error
  }
  restaurant.isActive = req.body.isActive
  if (!req.body.isActive) restaurant.isOpen = false
  await restaurant.save()
  await recordAuditEvent({
    actor: req.user._id,
    action: req.body.isActive ? 'RESTAURANT_ACTIVATED' : 'RESTAURANT_DEACTIVATED',
    entityType: 'RESTAURANT',
    entityId: restaurant._id,
    details: { isActive: restaurant.isActive },
  })
  return successResponse(res, 'Restaurant platform status updated', restaurant)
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
    req.body.reason || '',
  )
  return successResponse(res, 'Restaurant rejected successfully', restaurant)
})

const approveDeliveryPartner = asyncHandler(async (req, res) => {
  const user = await deliveryApplicationService.reviewApplication(
    req.params.userId,
    req.user,
    APPROVAL_STATUS.APPROVED,
  )
  return successResponse(res, 'Delivery partner approved successfully', user)
})

const rejectDeliveryPartner = asyncHandler(async (req, res) => {
  const user = await deliveryApplicationService.reviewApplication(
    req.params.userId,
    req.user,
    APPROVAL_STATUS.REJECTED,
    req.body.reason,
  )
  return successResponse(res, 'Delivery partner application rejected', user)
})

const updateUserStatus = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.userId)

  if (!user) {
    const error = new Error('User not found')
    error.statusCode = 404
    throw error
  }

  if (req.body.isActive !== undefined) {
    const isActive = parseBoolean(req.body.isActive)
    if (user.role === ROLES.ADMIN && !isActive) {
      const activeAdminCount = await User.countDocuments({ role: ROLES.ADMIN, isActive: true })
      if (activeAdminCount <= 1) {
        const error = new Error('Cannot deactivate the last active administrator')
        error.statusCode = 400
        throw error
      }
    }
    user.isActive = isActive
  }

  await user.save()
  await recordAuditEvent({
    actor: req.user._id,
    action: user.isActive ? 'USER_ACTIVATED' : 'USER_DEACTIVATED',
    entityType: user.role === ROLES.DELIVERY_PARTNER ? 'DELIVERY_PARTNER' : 'USER',
    entityId: user._id,
    details: { role: user.role, isActive: user.isActive },
  })

  return successResponse(res, 'User status updated successfully', user.toSafeObject())
})

const getAuditTrail = asyncHandler(async (req, res) => {
  const result = await getAuditLogs(req.query)
  return successResponse(res, 'Audit trail fetched successfully', result.data, 200, result.pagination)
})

module.exports = {
  adminDashboard,
  createTeamMember,
  getUsers,
  getRestaurants,
  getDeliveryPartners,
  getOrders,
  getTransactions,
  setRestaurantActive,
  approveRestaurant,
  rejectRestaurant,
  approveDeliveryPartner,
  rejectDeliveryPartner,
  updateUserStatus,
  getAuditTrail,
}
