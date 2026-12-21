const Restaurant = require('../models/Restaurant')
const FoodItem = require('../models/FoodItem')
const Order = require('../models/Order')
const APPROVAL_STATUS = require('../constants/approvalStatus')
const ROLES = require('../constants/roles')
const { recordAuditEvent } = require('./auditService')
const Notification = require('../models/Notification')

const parseBoolean = (value) => {
  if (typeof value === 'boolean') return value
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase()
    if (normalized === 'true') return true
    if (normalized === 'false') return false
  }
  return Boolean(value)
}

const buildPagination = (page, limit, total) => {
  const safePage = Number(page) > 0 ? Number(page) : 1
  const safeLimit = Number(limit) > 0 ? Number(limit) : 10
  return {
    page: safePage,
    limit: safeLimit,
    total,
    totalPages: Math.ceil(total / safeLimit),
  }
}

const getRestaurants = async (query, user) => {
  const {
    search,
    cuisine,
    minRating,
    sort = 'createdAt_desc',
    page = 1,
    limit = 10,
  } = query

  const filter = {}

  const isPublic = !user || user.role === ROLES.CUSTOMER
  if (isPublic) {
    filter.approvalStatus = APPROVAL_STATUS.APPROVED
    filter.isActive = true
  }

  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
    ]
  }

  if (cuisine) {
    filter.cuisineTypes = { $in: [cuisine] }
  }

  if (minRating !== undefined) {
    const rating = Number(minRating)
    if (!Number.isNaN(rating)) {
      filter.rating = { $gte: rating }
    }
  }

  if (user?.role === ROLES.RESTAURANT_OWNER) {
    filter.owner = user._id
  }

  const sortMap = {
    rating_desc: { rating: -1 },
    rating_asc: { rating: 1 },
    deliveryTime_asc: { deliveryTime: 1 },
    name_asc: { name: 1 },
    createdAt_desc: { createdAt: -1 },
  }

  const sortQuery = sortMap[sort] || sortMap.createdAt_desc
  const safePage = Number(page) > 0 ? Number(page) : 1
  const safeLimit = Number(limit) > 0 ? Number(limit) : 10
  const skip = (safePage - 1) * safeLimit

  const [data, total] = await Promise.all([
    Restaurant.find(filter)
      .sort(sortQuery)
      .skip(skip)
      .limit(safeLimit)
      .populate('owner', 'firstName lastName email phone role'),
    Restaurant.countDocuments(filter),
  ])

  return {
    data,
    pagination: buildPagination(safePage, safeLimit, total),
  }
}

const getRestaurantById = async (restaurantId, user) => {
  const restaurant = await Restaurant.findById(restaurantId).populate(
    'owner',
    'firstName lastName email phone role',
  )

  if (!restaurant) {
    const error = new Error('Restaurant not found')
    error.statusCode = 404
    throw error
  }

  const isPublic = !user || user.role === ROLES.CUSTOMER
  if (
    isPublic
    && (restaurant.approvalStatus !== APPROVAL_STATUS.APPROVED || !restaurant.isActive)
  ) {
    const error = new Error('Restaurant not available')
    error.statusCode = 404
    throw error
  }

  if (user?.role === ROLES.RESTAURANT_OWNER && restaurant.owner._id.toString() !== user._id.toString()) {
    const error = new Error('Forbidden: cannot access another owner restaurant')
    error.statusCode = 403
    throw error
  }

  return restaurant
}

const getOwnerRestaurant = async (ownerId) => {
  const restaurant = await Restaurant.findOne({ owner: ownerId })
    .sort({ createdAt: -1 })
    .populate('owner', 'firstName lastName email phone role')

  return restaurant
}

const createRestaurant = async (payload, ownerId, imageUrl) => {
  const existingRestaurant = await Restaurant.findOne({ owner: ownerId })

  if (existingRestaurant) {
    const error = new Error('Restaurant already exists for this owner. Please update the existing profile.')
    error.statusCode = 409
    throw error
  }

  const restaurant = await Restaurant.create({
    owner: ownerId,
    name: payload.name,
    description: payload.description,
    image: imageUrl || payload.image,
    cuisineTypes: payload.cuisineTypes,
    address: payload.address,
    location: payload.location || { type: 'Point', coordinates: [0, 0] },
    phone: payload.phone,
    openingTime: payload.openingTime,
    closingTime: payload.closingTime,
    deliveryTime: payload.deliveryTime,
    minimumOrder: payload.minimumOrder,
    approvalStatus: APPROVAL_STATUS.PENDING,
    approvalHistory: [{
      status: APPROVAL_STATUS.PENDING,
      changedBy: ownerId,
    }],
  })

  await recordAuditEvent({
    actor: ownerId,
    action: 'RESTAURANT_APPLICATION_SUBMITTED',
    entityType: 'RESTAURANT',
    entityId: restaurant._id,
    details: { status: APPROVAL_STATUS.PENDING },
  })
  await Notification.create({
    recipientRole: ROLES.FOODIE_HUB_TEAM,
    type: 'RESTAURANT_APPLICATION_UPDATE',
    message: 'A new restaurant application is ready for review.',
    resourceId: restaurant._id,
  })
  return restaurant
}

const updateRestaurant = async (restaurantId, payload, user, imageUrl) => {
  const restaurant = await Restaurant.findById(restaurantId)

  if (!restaurant) {
    const error = new Error('Restaurant not found')
    error.statusCode = 404
    throw error
  }

  if (user.role === ROLES.RESTAURANT_OWNER && restaurant.owner.toString() !== user._id.toString()) {
    const error = new Error('Forbidden: cannot modify another owner restaurant')
    error.statusCode = 403
    throw error
  }

  const updatableFields = [
    'name',
    'description',
    'cuisineTypes',
    'address',
    'location',
    'phone',
    'openingTime',
    'closingTime',
    'deliveryTime',
    'minimumOrder',
    'isOpen',
  ]

  updatableFields.forEach((field) => {
    if (payload[field] !== undefined) {
      restaurant[field] = field === 'isOpen' ? parseBoolean(payload[field]) : payload[field]
    }
  })

  const isResubmission = user.role === ROLES.RESTAURANT_OWNER
    && restaurant.approvalStatus === APPROVAL_STATUS.REJECTED
  if (isResubmission) {
    restaurant.approvalStatus = APPROVAL_STATUS.PENDING
    restaurant.rejectionReason = undefined
    restaurant.approvalHistory.push({
      status: APPROVAL_STATUS.PENDING,
      changedBy: user._id,
      reason: 'Owner resubmitted the restaurant profile for review.',
    })
  }

  if (imageUrl) {
    restaurant.image = imageUrl
  }

  await restaurant.save()
  if (isResubmission) {
    await recordAuditEvent({
      actor: user._id,
      action: 'RESTAURANT_APPLICATION_RESUBMITTED',
      entityType: 'RESTAURANT',
      entityId: restaurant._id,
      details: { status: APPROVAL_STATUS.PENDING },
    })
    await Notification.create({
      recipientRole: ROLES.FOODIE_HUB_TEAM,
      type: 'RESTAURANT_APPLICATION_UPDATE',
      message: 'A restaurant owner resubmitted an application for review.',
      resourceId: restaurant._id,
    })
  }
  return restaurant
}

const deleteRestaurant = async (restaurantId, user) => {
  const restaurant = await Restaurant.findById(restaurantId)
  if (!restaurant) {
    const error = new Error('Restaurant not found')
    error.statusCode = 404
    throw error
  }

  if (user.role === ROLES.RESTAURANT_OWNER && restaurant.owner.toString() !== user._id.toString()) {
    const error = new Error('Forbidden: cannot delete another owner restaurant')
    error.statusCode = 403
    throw error
  }

  const hasOrderHistory = await Order.exists({ restaurant: restaurant._id })

  if (hasOrderHistory) {
    restaurant.isActive = false
    restaurant.isOpen = false
    await Promise.all([
      restaurant.save(),
      FoodItem.updateMany({ restaurant: restaurant._id }, { $set: { isAvailable: false } }),
    ])
    return
  }

  await Promise.all([
    FoodItem.deleteMany({ restaurant: restaurant._id }),
    restaurant.deleteOne(),
  ])
}

const updateRestaurantStatus = async (restaurantId, payload, actor) => {
  const restaurant = await Restaurant.findById(restaurantId)
  if (!restaurant) {
    const error = new Error('Restaurant not found')
    error.statusCode = 404
    throw error
  }

  const previousActiveState = restaurant.isActive
  const previousOpenState = restaurant.isOpen
  if (payload.approvalStatus !== undefined) {
    await reviewRestaurant(
      restaurantId,
      actor,
      payload.approvalStatus,
      payload.rejectionReason || '',
    )
  }
  const updatedRestaurant = payload.approvalStatus !== undefined
    ? await Restaurant.findById(restaurantId)
    : restaurant
  if (payload.isOpen !== undefined) updatedRestaurant.isOpen = payload.isOpen
  if (payload.isActive !== undefined) updatedRestaurant.isActive = payload.isActive

  await updatedRestaurant.save()
  if (
    previousActiveState !== updatedRestaurant.isActive
    || previousOpenState !== updatedRestaurant.isOpen
  ) {
    await recordAuditEvent({
      actor: actor._id,
      action: 'RESTAURANT_STATUS_UPDATED',
      entityType: 'RESTAURANT',
      entityId: updatedRestaurant._id,
      details: {
        isActive: updatedRestaurant.isActive,
        isOpen: updatedRestaurant.isOpen,
      },
    })
  }
  return updatedRestaurant
}

const getTeamApplications = async (query) => {
  const page = Math.max(Number(query.page) || 1, 1)
  const limit = Math.min(Math.max(Number(query.limit) || 20, 1), 100)
  const filter = {}
  if (query.approvalStatus) filter.approvalStatus = query.approvalStatus
  if (query.search) {
    const search = String(query.search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
    ]
  }
  const [data, total] = await Promise.all([
    Restaurant.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('owner', 'firstName lastName email phone'),
    Restaurant.countDocuments(filter),
  ])
  return { data, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } }
}

const reviewRestaurant = async (restaurantId, reviewer, approvalStatus, reason = '') => {
  if (![APPROVAL_STATUS.APPROVED, APPROVAL_STATUS.REJECTED].includes(approvalStatus)) {
    const error = new Error('Restaurant application status must be APPROVED or REJECTED')
    error.statusCode = 400
    throw error
  }

  const restaurant = await Restaurant.findById(restaurantId)
  if (!restaurant) {
    const error = new Error('Restaurant not found')
    error.statusCode = 404
    throw error
  }
  if (restaurant.approvalStatus !== APPROVAL_STATUS.PENDING) {
    const error = new Error('Only pending restaurant applications can be reviewed')
    error.statusCode = 409
    throw error
  }
  restaurant.approvalStatus = approvalStatus
  restaurant.rejectionReason = approvalStatus === APPROVAL_STATUS.REJECTED ? reason : undefined
  restaurant.approvalHistory.push({
    status: approvalStatus,
    changedBy: reviewer._id,
    ...(reason ? { reason } : {}),
  })
  await restaurant.save()
  await recordAuditEvent({
    actor: reviewer._id,
    action: approvalStatus === APPROVAL_STATUS.APPROVED
      ? 'RESTAURANT_APPLICATION_APPROVED'
      : 'RESTAURANT_APPLICATION_REJECTED',
    entityType: 'RESTAURANT',
    entityId: restaurant._id,
    details: { status: approvalStatus, reason },
  })
  await Notification.create({
    recipient: restaurant.owner,
    type: 'RESTAURANT_APPLICATION_UPDATE',
    message: approvalStatus === APPROVAL_STATUS.APPROVED
      ? 'Your restaurant application was approved.'
      : `Your restaurant application was rejected: ${reason}`,
    resourceId: restaurant._id,
  })
  return restaurant
}

module.exports = {
  getRestaurants,
  getRestaurantById,
  getOwnerRestaurant,
  createRestaurant,
  updateRestaurant,
  deleteRestaurant,
  updateRestaurantStatus,
  getTeamApplications,
  reviewRestaurant,
}
