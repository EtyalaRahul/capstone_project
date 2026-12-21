const FoodItem = require('../models/FoodItem')
const Restaurant = require('../models/Restaurant')
const ROLES = require('../constants/roles')
const APPROVAL_STATUS = require('../constants/approvalStatus')

const buildPagination = (page, limit, total) => ({
  page,
  limit,
  total,
  totalPages: Math.ceil(total / limit),
})

const verifyOwnerRestaurant = async (restaurantId, userId) => {
  const restaurant = await Restaurant.findById(restaurantId)

  if (!restaurant) {
    const error = new Error('Restaurant not found')
    error.statusCode = 404
    throw error
  }

  if (restaurant.owner.toString() !== userId.toString()) {
    const error = new Error('Forbidden: restaurant ownership mismatch')
    error.statusCode = 403
    throw error
  }

  if (restaurant.approvalStatus !== APPROVAL_STATUS.APPROVED || !restaurant.isActive) {
    const error = new Error('Restaurant approval pending. Menu operations are disabled until admin approval.')
    error.statusCode = 403
    throw error
  }

  return restaurant
}

const parseBoolean = (value, fallback = false) => {
  if (value === undefined || value === null) return fallback
  if (typeof value === 'boolean') return value
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase()
    if (normalized === 'true') return true
    if (normalized === 'false') return false
  }
  return Boolean(value)
}

const searchFoodItems = async (query) => {
  const { search, category, isVegetarian, page = 1, limit = 12 } = query
  const restaurantIds = await Restaurant.find({
    approvalStatus: APPROVAL_STATUS.APPROVED,
    isActive: true,
  }).distinct('_id')

  const filter = {
    restaurant: { $in: restaurantIds },
    isAvailable: true,
  }

  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
      { category: { $regex: search, $options: 'i' } },
    ]
  }

  if (category) filter.category = category
  if (isVegetarian !== undefined) filter.isVegetarian = parseBoolean(isVegetarian)

  const safePage = Math.max(Number(page) || 1, 1)
  const safeLimit = Math.min(Math.max(Number(limit) || 12, 1), 50)
  const skip = (safePage - 1) * safeLimit

  const [data, total] = await Promise.all([
    FoodItem.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .populate('restaurant', 'name image address deliveryTime minimumOrder isOpen'),
    FoodItem.countDocuments(filter),
  ])

  return {
    data,
    pagination: buildPagination(safePage, safeLimit, total),
  }
}

const getRestaurantMenu = async (restaurantId, query, user) => {
  const { search, category, isAvailable, page = 1, limit = 10 } = query

  const restaurant = await Restaurant.findById(restaurantId)
  if (!restaurant) {
    const error = new Error('Restaurant not found')
    error.statusCode = 404
    throw error
  }

  if (
    (!user || user.role === ROLES.CUSTOMER)
    && (restaurant.approvalStatus !== APPROVAL_STATUS.APPROVED || !restaurant.isActive)
  ) {
    const error = new Error('Restaurant not available')
    error.statusCode = 404
    throw error
  }

  const filter = { restaurant: restaurantId }

  if (search) {
    filter.name = { $regex: search, $options: 'i' }
  }

  if (category) {
    filter.category = category
  }

  if (typeof isAvailable !== 'undefined') {
    filter.isAvailable = String(isAvailable) === 'true'
  }

  const safePage = Number(page) > 0 ? Number(page) : 1
  const safeLimit = Number(limit) > 0 ? Number(limit) : 10
  const skip = (safePage - 1) * safeLimit

  const [data, total] = await Promise.all([
    FoodItem.find(filter).sort({ createdAt: -1 }).skip(skip).limit(safeLimit),
    FoodItem.countDocuments(filter),
  ])

  return {
    data,
    pagination: buildPagination(safePage, safeLimit, total),
  }
}

const createFoodItem = async (restaurantId, payload, user, imageUrl) => {
  await verifyOwnerRestaurant(restaurantId, user._id)

  const isVegetarian = parseBoolean(payload.isVegetarian, false)
  const isAvailable = parseBoolean(payload.isAvailable, true)

  const foodItem = await FoodItem.create({
    restaurant: restaurantId,
    name: payload.name,
    description: payload.description,
    image: imageUrl || payload.image,
    price: Number(payload.price),
    category: payload.category,
    isVegetarian,
    isAvailable,
    preparationTime: Number(payload.preparationTime || 20),
  })

  return foodItem
}

const getFoodById = async (foodId) => {
  const food = await FoodItem.findById(foodId).populate('restaurant')

  if (
    !food
    || !food.restaurant
    || food.restaurant.approvalStatus !== APPROVAL_STATUS.APPROVED
    || !food.restaurant.isActive
  ) {
    const error = new Error('Food item not found')
    error.statusCode = 404
    throw error
  }

  return food
}

const updateFoodItem = async (foodId, payload, user, imageUrl) => {
  const food = await FoodItem.findById(foodId).populate('restaurant')

  if (!food) {
    const error = new Error('Food item not found')
    error.statusCode = 404
    throw error
  }

  await verifyOwnerRestaurant(food.restaurant._id, user._id)

  const fields = ['name', 'description', 'price', 'category', 'isVegetarian', 'isAvailable', 'preparationTime']
  fields.forEach((field) => {
    if (payload[field] !== undefined) {
      if (field === 'price' || field === 'preparationTime') {
        food[field] = Number(payload[field])
        return
      }
      if (field === 'isVegetarian' || field === 'isAvailable') {
        food[field] = parseBoolean(payload[field], food[field])
        return
      }
      food[field] = payload[field]
    }
  })

  if (imageUrl) {
    food.image = imageUrl
  }

  await food.save()
  return food
}

const deleteFoodItem = async (foodId, user) => {
  const food = await FoodItem.findById(foodId).populate('restaurant')

  if (!food) {
    const error = new Error('Food item not found')
    error.statusCode = 404
    throw error
  }

  await verifyOwnerRestaurant(food.restaurant._id, user._id)

  await food.deleteOne()
}

const toggleAvailability = async (foodId, isAvailable, user) => {
  const food = await FoodItem.findById(foodId).populate('restaurant')

  if (!food) {
    const error = new Error('Food item not found')
    error.statusCode = 404
    throw error
  }

  await verifyOwnerRestaurant(food.restaurant._id, user._id)

  food.isAvailable = parseBoolean(isAvailable, food.isAvailable)
  await food.save()

  return food
}

module.exports = {
  searchFoodItems,
  getRestaurantMenu,
  createFoodItem,
  getFoodById,
  updateFoodItem,
  deleteFoodItem,
  toggleAvailability,
}
