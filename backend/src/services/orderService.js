const mongoose = require('mongoose')
const Order = require('../models/Order')
const Restaurant = require('../models/Restaurant')
const FoodItem = require('../models/FoodItem')
const User = require('../models/User')
const ROLES = require('../constants/roles')
const ORDER_STATUS = require('../constants/orderStatus')
const PAYMENT_STATUS = require('../constants/paymentStatus')
const APPROVAL_STATUS = require('../constants/approvalStatus')
const PRICING = require('../constants/pricing')
const { pincodeDeliveryAssignment } = require('./deliveryAssignmentService')
const Notification = require('../models/Notification')

const allowedTransitionsByRole = {
  [ROLES.CUSTOMER]: {
    [ORDER_STATUS.PLACED]: [ORDER_STATUS.CANCELLED],
    [ORDER_STATUS.ACCEPTED]: [ORDER_STATUS.CANCELLED],
  },
  [ROLES.RESTAURANT_OWNER]: {
    [ORDER_STATUS.PLACED]: [ORDER_STATUS.ACCEPTED, ORDER_STATUS.REJECTED],
    [ORDER_STATUS.ACCEPTED]: [ORDER_STATUS.PREPARING],
    [ORDER_STATUS.PREPARING]: [ORDER_STATUS.READY_FOR_PICKUP],
  },
  [ROLES.DELIVERY_PARTNER]: {
    [ORDER_STATUS.READY_FOR_PICKUP]: [ORDER_STATUS.PICKED_UP],
    [ORDER_STATUS.PICKED_UP]: [ORDER_STATUS.OUT_FOR_DELIVERY],
    [ORDER_STATUS.OUT_FOR_DELIVERY]: [ORDER_STATUS.DELIVERED],
  },
}

const buildPagination = (page, limit, total) => ({
  page,
  limit,
  total,
  totalPages: Math.ceil(total / limit),
})

const notifyOrderParticipants = async (order, message) => {
  const restaurant = await Restaurant.findById(order.restaurant).select('owner').lean()
  const recipients = [
    order.customer,
    restaurant?.owner,
    order.deliveryPartner,
  ].filter(Boolean)
  const uniqueRecipients = [...new Map(
    recipients.map((recipient) => [recipient.toString(), recipient]),
  ).values()]
  if (!uniqueRecipients.length) return

  await Notification.insertMany(uniqueRecipients.map((recipient) => ({
    recipient,
    type: 'ORDER_UPDATE',
    message,
    resourceId: order._id,
  })))
}

const releaseDeliveryAssignmentCount = async (deliveryPartnerId) => {
  await User.updateOne(
    {
      _id: deliveryPartnerId,
      'deliveryProfile.activeAssignmentCount': { $gt: 0 },
    },
    {
      $inc: {
        'deliveryProfile.activeAssignmentCount': -1,
        'deliveryProfile.assignmentSelectionVersion': 1,
      },
    },
  )
}

const calculatePricing = (items) => {
  const itemTotal = items.reduce((sum, item) => sum + item.subtotal, 0)
  const deliveryFee = itemTotal >= PRICING.FREE_DELIVERY_THRESHOLD ? 0 : PRICING.DELIVERY_FEE
  const tax = Number((itemTotal * PRICING.TAX_RATE).toFixed(2))
  const discount = itemTotal >= PRICING.DISCOUNT_THRESHOLD ? PRICING.DISCOUNT_AMOUNT : 0
  const grandTotal = Number((itemTotal + deliveryFee + tax - discount).toFixed(2))

  return {
    itemTotal,
    deliveryFee,
    tax,
    discount,
    grandTotal,
  }
}

const assertDeliveryPartnerOperational = (deliveryPartner, { requireAvailable = false } = {}) => {
  if (
    deliveryPartner?.isApproved !== APPROVAL_STATUS.APPROVED
    || !deliveryPartner?.isActive
    || (requireAvailable && !deliveryPartner?.deliveryProfile?.isAvailable)
  ) {
    const message = deliveryPartner?.isApproved !== APPROVAL_STATUS.APPROVED || !deliveryPartner?.isActive
      ? 'Delivery partner account is not approved and active'
      : 'Set your availability to available to fetch delivery orders'
    const error = new Error(message)
    error.statusCode = 403
    throw error
  }
}

const createOrder = async (payload, customer) => {
  if (payload.paymentMethod === 'ONLINE') {
    const error = new Error('ONLINE payment is not implemented yet. Use UPI demo payment or COD.')
    error.statusCode = 501
    throw error
  }

  const restaurant = await Restaurant.findById(payload.restaurantId)

  if (
    !restaurant
    || !restaurant.isActive
    || !restaurant.isOpen
    || restaurant.approvalStatus !== APPROVAL_STATUS.APPROVED
  ) {
    const error = new Error('Restaurant is unavailable')
    error.statusCode = 404
    throw error
  }

  const quantityByFoodId = payload.items.reduce((quantities, item) => {
    const foodId = item.foodItem.toString()
    quantities.set(foodId, (quantities.get(foodId) || 0) + Number(item.quantity))
    return quantities
  }, new Map())
  const foodIds = [...quantityByFoodId.keys()]
  const foodItems = await FoodItem.find({ _id: { $in: foodIds } })

  if (foodItems.length !== foodIds.length) {
    const error = new Error('Some food items were not found')
    error.statusCode = 400
    throw error
  }

  const normalizedItems = foodIds.map((foodId) => {
    const food = foodItems.find((item) => item._id.toString() === foodId)

    if (!food) {
      const error = new Error('Food item not found')
      error.statusCode = 400
      throw error
    }

    if (food.restaurant.toString() !== restaurant._id.toString()) {
      const error = new Error('Food item belongs to a different restaurant')
      error.statusCode = 400
      throw error
    }

    if (!food.isAvailable) {
      const error = new Error(`Food item unavailable: ${food.name}`)
      error.statusCode = 400
      throw error
    }

    const quantity = quantityByFoodId.get(foodId)
    if (!Number.isInteger(quantity) || quantity < 1) {
      const error = new Error(`Invalid quantity for ${food.name}`)
      error.statusCode = 422
      throw error
    }

    const subtotal = Number((food.price * quantity).toFixed(2))

    return {
      foodItem: food._id,
      name: food.name,
      price: food.price,
      quantity,
      subtotal,
    }
  })

  const pricing = calculatePricing(normalizedItems)

  if (pricing.itemTotal < restaurant.minimumOrder) {
    const error = new Error(`Minimum order amount is ${restaurant.minimumOrder}`)
    error.statusCode = 422
    throw error
  }

  const order = await Order.create({
    customer: customer._id,
    restaurant: restaurant._id,
    items: normalizedItems,
    pricing,
    deliveryAddress: {
      ...payload.deliveryAddress,
      postalCode: String(payload.deliveryAddress.postalCode).trim(),
    },
    payment: {
      method: payload.paymentMethod,
      status: payload.paymentMethod === 'UPI' ? PAYMENT_STATUS.PAID : PAYMENT_STATUS.PENDING,
      transactionId: null,
    },
    status: ORDER_STATUS.PLACED,
    statusHistory: [
      {
        status: ORDER_STATUS.PLACED,
        changedAt: new Date(),
        changedBy: customer._id,
      },
    ],
  })

  await notifyOrderParticipants(order, `Your order status is now ${ORDER_STATUS.PLACED}.`)
  return order
}

const getCustomerOrders = async (customerId, query) => {
  const safePage = Number(query.page) > 0 ? Number(query.page) : 1
  const safeLimit = Number(query.limit) > 0 ? Number(query.limit) : 10
  const skip = (safePage - 1) * safeLimit

  const filter = { customer: customerId }

  const [data, total] = await Promise.all([
    Order.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .populate('restaurant', 'name image phone')
      .populate('deliveryPartner', 'firstName lastName phone'),
    Order.countDocuments(filter),
  ])

  return {
    data,
    pagination: buildPagination(safePage, safeLimit, total),
  }
}

const getOrderByIdForUser = async (orderId, user) => {
  const order = await Order.findById(orderId)
    .populate('restaurant', 'name owner')
    .populate('customer', 'firstName lastName email phone')
    .populate('deliveryPartner', 'firstName lastName email phone')
    .populate('statusHistory.changedBy', 'firstName lastName role')
    .populate('deliveryAssignmentHistory.partner', 'firstName lastName phone')

  if (!order) {
    const error = new Error('Order not found')
    error.statusCode = 404
    throw error
  }

  const userId = user._id.toString()
  const canAccess =
    user.role === ROLES.ADMIN
    || order.customer._id.toString() === userId
    || order.restaurant.owner.toString() === userId
    || (order.deliveryPartner && order.deliveryPartner._id.toString() === userId)

  if (!canAccess) {
    const error = new Error('Forbidden: cannot access this order')
    error.statusCode = 403
    throw error
  }

  return order
}

const assertTransitionAllowed = (currentStatus, nextStatus, role) => {
  const allowed = allowedTransitionsByRole[role]?.[currentStatus] || []
  if (!allowed.includes(nextStatus)) {
    const error = new Error(`Invalid transition from ${currentStatus} to ${nextStatus} for role ${role}`)
    error.statusCode = 400
    throw error
  }
}

const applyStatusTransition = async (order, nextStatus, actor) => {
  assertTransitionAllowed(order.status, nextStatus, actor.role)

  if (actor.role === ROLES.RESTAURANT_OWNER) {
    const restaurant = await Restaurant.findById(order.restaurant)
    if (!restaurant || restaurant.owner.toString() !== actor._id.toString()) {
      const error = new Error('Forbidden: order does not belong to your restaurant')
      error.statusCode = 403
      throw error
    }
  }

  if (actor.role === ROLES.DELIVERY_PARTNER) {
    if (!order.deliveryPartner || order.deliveryPartner.toString() !== actor._id.toString()) {
      const error = new Error('Forbidden: order is not assigned to you')
      error.statusCode = 403
      throw error
    }
  }

  if (actor.role === ROLES.CUSTOMER && order.customer.toString() !== actor._id.toString()) {
    const error = new Error('Forbidden: cannot modify this order')
    error.statusCode = 403
    throw error
  }

  order.status = nextStatus
  if (actor.role === ROLES.DELIVERY_PARTNER) {
    order.deliveryAssignmentStatus = nextStatus
    order.deliveryAssignmentHistory.push({
      partner: actor._id,
      status: nextStatus,
      changedAt: new Date(),
    })
  } else if ([ORDER_STATUS.CANCELLED, ORDER_STATUS.REJECTED].includes(nextStatus)) {
    order.deliveryAssignmentStatus = 'CANCELLED'
  }

  order.statusHistory.push({
    status: nextStatus,
    changedAt: new Date(),
    changedBy: actor._id,
  })

  if (nextStatus === ORDER_STATUS.DELIVERED && order.payment.method === 'COD') {
    order.payment.status = PAYMENT_STATUS.PAID
  }

  await order.save()
  if (nextStatus === ORDER_STATUS.DELIVERED && order.deliveryPartner) {
    await releaseDeliveryAssignmentCount(order.deliveryPartner)
  }
  await notifyOrderParticipants(order, `Order status updated to ${nextStatus}.`)
  return order
}

const cancelOrder = async (orderId, customer) => {
  const order = await Order.findById(orderId)

  if (!order) {
    const error = new Error('Order not found')
    error.statusCode = 404
    throw error
  }

  return applyStatusTransition(order, ORDER_STATUS.CANCELLED, customer)
}

const getRestaurantOrders = async (ownerId, query) => {
  const restaurant = await Restaurant.findOne({ owner: ownerId })

  if (!restaurant) {
    const error = new Error('Restaurant not found for owner')
    error.statusCode = 404
    throw error
  }

  if (restaurant.approvalStatus !== APPROVAL_STATUS.APPROVED) {
    const error = new Error('Restaurant approval pending. Operations are disabled until admin approval.')
    error.statusCode = 403
    throw error
  }

  const safePage = Number(query.page) > 0 ? Number(query.page) : 1
  const safeLimit = Number(query.limit) > 0 ? Number(query.limit) : 10
  const skip = (safePage - 1) * safeLimit

  const filter = { restaurant: restaurant._id }

  const [data, total] = await Promise.all([
    Order.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .populate('customer', 'firstName lastName phone')
      .populate('deliveryPartner', 'firstName lastName phone'),
    Order.countDocuments(filter),
  ])

  return {
    data,
    pagination: buildPagination(safePage, safeLimit, total),
  }
}

const updateRestaurantOrderStatus = async (orderId, nextStatus, actor) => {
  const order = await Order.findById(orderId)

  if (!order) {
    const error = new Error('Order not found')
    error.statusCode = 404
    throw error
  }

  if (actor.role === ROLES.RESTAURANT_OWNER) {
    const restaurant = await Restaurant.findById(order.restaurant)
    if (!restaurant || restaurant.owner.toString() !== actor._id.toString()) {
      const error = new Error('Forbidden: order does not belong to your restaurant')
      error.statusCode = 403
      throw error
    }

    if (restaurant.approvalStatus !== APPROVAL_STATUS.APPROVED || !restaurant.isActive) {
      const error = new Error('Restaurant approval pending. Operations are disabled until admin approval.')
      error.statusCode = 403
      throw error
    }
  }

  if (nextStatus === ORDER_STATUS.READY_FOR_PICKUP && order.status === ORDER_STATUS.READY_FOR_PICKUP) {
    return assignDeliveryPartner(order._id)
  }

  const updatedOrder = await applyStatusTransition(order, nextStatus, actor)
  if (nextStatus === ORDER_STATUS.READY_FOR_PICKUP) {
    return assignDeliveryPartner(updatedOrder._id)
  }
  return updatedOrder
}

const assignDeliveryPartner = async (orderId) => {
  const order = await Order.findById(orderId)
  if (!order || order.status !== ORDER_STATUS.READY_FOR_PICKUP) return order
  if (order.deliveryPartner) return order

  const postalCode = String(order.deliveryAddress?.postalCode || '').trim()
  const excludedIds = (order.rejectedDeliveryPartners || []).map((id) => id.toString())
  const partnerFilter = pincodeDeliveryAssignment.buildPartnerFilter(postalCode)

  if (!partnerFilter) {
    await notifyNoEligibleDeliveryPartner(order, postalCode)
    return Order.findByIdAndUpdate(
      order._id,
      { $set: { deliveryAssignmentStatus: 'PENDING', rejectedDeliveryPartners: [] } },
      { new: true },
    )
  }

  partnerFilter._id = { $nin: excludedIds.map((id) => new mongoose.Types.ObjectId(id)) }
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const partners = await User.find(partnerFilter)
      .select('_id deliveryProfile.activeAssignmentCount deliveryProfile.assignmentSelectionVersion')
      .lean()
    if (!partners.length) {
      await notifyNoEligibleDeliveryPartner(order, postalCode)
      return Order.findOneAndUpdate(
        { _id: order._id, status: ORDER_STATUS.READY_FOR_PICKUP, deliveryPartner: null },
        { $set: { deliveryAssignmentStatus: 'PENDING', rejectedDeliveryPartners: [] } },
        { new: true },
      )
    }

    const workloadRows = await Order.aggregate([
      {
        $match: {
          deliveryPartner: { $in: partners.map((partner) => partner._id) },
          status: { $in: [ORDER_STATUS.READY_FOR_PICKUP, ORDER_STATUS.PICKED_UP, ORDER_STATUS.OUT_FOR_DELIVERY] },
        },
      },
      { $group: { _id: '$deliveryPartner', count: { $sum: 1 } } },
    ])
    const actualWorkload = new Map(
      workloadRows.map((row) => [row._id.toString(), row.count]),
    )
    const workloadByPartner = new Map(partners.map((partner) => {
      const partnerId = partner._id.toString()
      return [
        partnerId,
        Math.max(
          actualWorkload.get(partnerId) || 0,
          partner.deliveryProfile?.activeAssignmentCount || 0,
        ),
      ]
    }))

    const remainingPartners = [...partners]
    let reservationConflict = false
    while (remainingPartners.length) {
      const partner = pincodeDeliveryAssignment.selectPartnerByWorkload(remainingPartners, workloadByPartner)
      const partnerId = partner._id.toString()
      const currentVersion = partner.deliveryProfile?.assignmentSelectionVersion || 0
      const reservedPartner = await User.findOneAndUpdate(
        {
          _id: partner._id,
          role: ROLES.DELIVERY_PARTNER,
          isActive: true,
          isApproved: APPROVAL_STATUS.APPROVED,
          'deliveryProfile.isAvailable': true,
          'deliveryProfile.assignmentSelectionVersion': { $in: [currentVersion, null] },
        },
        {
          $set: {
            'deliveryProfile.activeAssignmentCount': workloadByPartner.get(partnerId) + 1,
          },
          $inc: { 'deliveryProfile.assignmentSelectionVersion': 1 },
        },
        { new: true, runValidators: true },
      )
      if (!reservedPartner) {
        remainingPartners.splice(remainingPartners.indexOf(partner), 1)
        reservationConflict = true
        continue
      }

      const assignedOrder = await Order.findOneAndUpdate(
        {
          _id: order._id,
          status: ORDER_STATUS.READY_FOR_PICKUP,
          deliveryPartner: null,
        },
        {
          $set: {
            deliveryPartner: partner._id,
            deliveryAssignmentStatus: 'ASSIGNED',
          },
          $push: {
            deliveryAssignmentHistory: {
              partner: partner._id,
              status: 'ASSIGNED',
              changedAt: new Date(),
            },
          },
        },
        { new: true, runValidators: true },
      )

      if (assignedOrder) {
        await Notification.create({
          recipient: partner._id,
          type: 'DELIVERY_ASSIGNMENT',
          message: 'A new delivery order is available for your acceptance.',
          resourceId: assignedOrder._id,
        })
        await Notification.updateMany(
          {
            recipientRole: ROLES.ADMIN,
            type: 'DELIVERY_ASSIGNMENT_PENDING',
            resourceId: assignedOrder._id,
            isResolved: false,
          },
          { $set: { isResolved: true } },
        )
        return assignedOrder
      }

      await releaseDeliveryAssignmentCount(partner._id)
      return Order.findById(order._id)
    }

    if (!reservationConflict) break
  }

  return Order.findById(order._id)
}

const notifyNoEligibleDeliveryPartner = async (order, postalCode) => {
  const existingNotification = await Notification.exists({
    recipientRole: ROLES.ADMIN,
    type: 'DELIVERY_ASSIGNMENT_PENDING',
    resourceId: order._id,
    isResolved: false,
  })
  if (existingNotification) return

  await Notification.create({
    recipientRole: ROLES.ADMIN,
    type: 'DELIVERY_ASSIGNMENT_PENDING',
    message: `No available approved delivery partner serves postal code ${postalCode || '(missing)'}.`,
    resourceId: order._id,
  })
}

const retryPendingDeliveryAssignments = async (postalCodes = []) => {
  const normalizedCodes = postalCodes.map((code) => String(code || '').trim()).filter(Boolean)
  if (!normalizedCodes.length) return 0

  const pendingOrders = await Order.find({
    status: ORDER_STATUS.READY_FOR_PICKUP,
    deliveryPartner: null,
    deliveryAssignmentStatus: 'PENDING',
    ...pincodeDeliveryAssignment.buildPostalCodeFilter(normalizedCodes),
  }).select('_id')

  for (const order of pendingOrders) {
    await assignDeliveryPartner(order._id)
  }
  return pendingOrders.length
}

const getDeliveryAvailableOrders = async (query, deliveryPartner) => {
  assertDeliveryPartnerOperational(deliveryPartner, { requireAvailable: true })

  const safePage = Number(query.page) > 0 ? Number(query.page) : 1
  const safeLimit = Number(query.limit) > 0 ? Number(query.limit) : 10
  const skip = (safePage - 1) * safeLimit

  const filter = pincodeDeliveryAssignment.buildAvailableOrderFilter(
    deliveryPartner?.deliveryProfile?.serviceablePincodes || [],
    deliveryPartner._id,
  )

  const [data, total] = await Promise.all([
    Order.find(filter)
      .select('-deliveryPartner')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .populate('restaurant', 'name address phone')
      .populate('customer', 'firstName lastName phone'),
    Order.countDocuments(filter),
  ])

  return {
    data,
    pagination: buildPagination(safePage, safeLimit, total),
  }
}

const getDeliveryAssignedOrders = async (deliveryPartnerId, query) => {
  const deliveryPartner = await User.findById(deliveryPartnerId).lean()
  assertDeliveryPartnerOperational(deliveryPartner)

  const safePage = Number(query.page) > 0 ? Number(query.page) : 1
  const safeLimit = Number(query.limit) > 0 ? Number(query.limit) : 10
  const skip = (safePage - 1) * safeLimit

  const filter = { deliveryPartner: deliveryPartnerId }

  const [data, total] = await Promise.all([
    Order.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .populate('restaurant', 'name address phone')
      .populate('customer', 'firstName lastName phone'),
    Order.countDocuments(filter),
  ])

  return {
    data,
    pagination: buildPagination(safePage, safeLimit, total),
  }
}

const deliveryAcceptOrder = async (orderId, deliveryPartner) => {
  assertDeliveryPartnerOperational(deliveryPartner)
  const serviceablePincodes = (deliveryPartner?.deliveryProfile?.serviceablePincodes || [])
    .map((pin) => String(pin).trim())
    .filter(Boolean)

  if (!serviceablePincodes.length) {
    const error = new Error('No serviceable PIN codes are configured for your account')
    error.statusCode = 409
    throw error
  }

  const assignedOrder = await Order.findOneAndUpdate(
    {
      _id: new mongoose.Types.ObjectId(orderId),
      status: ORDER_STATUS.READY_FOR_PICKUP,
      deliveryPartner: deliveryPartner._id,
      deliveryAssignmentStatus: 'ASSIGNED',
      ...pincodeDeliveryAssignment.buildPostalCodeFilter(serviceablePincodes),
    },
    {
      $set: {
        deliveryAssignmentStatus: 'ACCEPTED',
      },
      $push: {
        deliveryAssignmentHistory: {
          partner: deliveryPartner._id,
          status: 'ACCEPTED',
          changedAt: new Date(),
        },
      },
    },
    { new: true, runValidators: true },
  )

  if (assignedOrder) return assignedOrder

  const currentOrder = await Order.findById(orderId)
  if (
    currentOrder
    && currentOrder.status === ORDER_STATUS.READY_FOR_PICKUP
    && currentOrder.deliveryPartner
    && currentOrder.deliveryPartner.toString() === deliveryPartner._id.toString()
    && currentOrder.deliveryAssignmentStatus === 'ACCEPTED'
  ) {
    return currentOrder
  }

  const reservedPartner = await User.findOneAndUpdate(
    {
      _id: deliveryPartner._id,
      role: ROLES.DELIVERY_PARTNER,
      isActive: true,
      isApproved: APPROVAL_STATUS.APPROVED,
      'deliveryProfile.isAvailable': true,
      'deliveryProfile.serviceablePincodes': { $in: serviceablePincodes },
    },
    {
      $inc: {
        'deliveryProfile.activeAssignmentCount': 1,
        'deliveryProfile.assignmentSelectionVersion': 1,
      },
    },
    { new: true, runValidators: true },
  )

  if (!reservedPartner) {
    const error = new Error('Go available and confirm your service PIN codes before accepting')
    error.statusCode = 409
    throw error
  }

  const pendingOrder = await Order.findOneAndUpdate(
    {
      _id: new mongoose.Types.ObjectId(orderId),
      status: ORDER_STATUS.READY_FOR_PICKUP,
      deliveryPartner: null,
      deliveryAssignmentStatus: 'PENDING',
      ...pincodeDeliveryAssignment.buildPostalCodeFilter(serviceablePincodes),
      rejectedDeliveryPartners: { $ne: deliveryPartner._id },
    },
    {
      $set: {
        deliveryPartner: deliveryPartner._id,
        deliveryAssignmentStatus: 'ACCEPTED',
      },
      $push: {
        deliveryAssignmentHistory: {
          $each: [
            {
              partner: deliveryPartner._id,
              status: 'ASSIGNED',
              changedAt: new Date(),
            },
            {
              partner: deliveryPartner._id,
              status: 'ACCEPTED',
              changedAt: new Date(),
            },
          ],
        },
      },
    },
    { new: true, runValidators: true },
  )

  const assignedOrderForAnotherPartner = currentOrder
    && currentOrder.status === ORDER_STATUS.READY_FOR_PICKUP
    && currentOrder.deliveryPartner
    && currentOrder.deliveryPartner.toString() !== deliveryPartner._id.toString()
    && currentOrder.deliveryAssignmentStatus === 'ASSIGNED'
    ? await Order.findOneAndUpdate(
      {
        _id: new mongoose.Types.ObjectId(orderId),
        status: ORDER_STATUS.READY_FOR_PICKUP,
        deliveryPartner: currentOrder.deliveryPartner,
        deliveryAssignmentStatus: 'ASSIGNED',
        ...pincodeDeliveryAssignment.buildPostalCodeFilter(serviceablePincodes),
        rejectedDeliveryPartners: { $ne: deliveryPartner._id },
      },
      {
        $set: {
          deliveryPartner: deliveryPartner._id,
          deliveryAssignmentStatus: 'ACCEPTED',
        },
        $push: {
          deliveryAssignmentHistory: {
            $each: [
              {
                partner: deliveryPartner._id,
                status: 'ASSIGNED',
                changedAt: new Date(),
              },
              {
                partner: deliveryPartner._id,
                status: 'ACCEPTED',
                changedAt: new Date(),
              },
            ],
          },
        },
      },
      { new: true, runValidators: true },
    )
    : null

  const claimedOrder = pendingOrder || assignedOrderForAnotherPartner
  if (!claimedOrder) {
    await releaseDeliveryAssignmentCount(deliveryPartner._id)
    const latestOrder = await Order.findById(orderId)
    if (
      latestOrder
      && latestOrder.status === ORDER_STATUS.READY_FOR_PICKUP
      && latestOrder.deliveryPartner
      && latestOrder.deliveryPartner.toString() === deliveryPartner._id.toString()
      && latestOrder.deliveryAssignmentStatus === 'ACCEPTED'
    ) {
      return latestOrder
    }
    const error = new Error('Order is no longer available or is outside your serviceable PIN codes')
    error.statusCode = 409
    throw error
  }

  if (assignedOrderForAnotherPartner) {
    await releaseDeliveryAssignmentCount(currentOrder.deliveryPartner)
  }

  await Notification.updateMany(
    {
      recipientRole: ROLES.ADMIN,
      type: 'DELIVERY_ASSIGNMENT_PENDING',
      resourceId: claimedOrder._id,
      isResolved: false,
    },
    { $set: { isResolved: true } },
  )

  return claimedOrder
}

const rejectDeliveryAssignment = async (orderId, deliveryPartner, reason = '') => {
  assertDeliveryPartnerOperational(deliveryPartner)
  const serviceablePincodes = (deliveryPartner?.deliveryProfile?.serviceablePincodes || [])
    .map((pin) => String(pin).trim())
    .filter(Boolean)
  const orderFilter = {
    _id: new mongoose.Types.ObjectId(orderId),
    status: ORDER_STATUS.READY_FOR_PICKUP,
    ...pincodeDeliveryAssignment.buildPostalCodeFilter(serviceablePincodes),
  }
  const rejectedAssignedOrder = await Order.findOneAndUpdate(
    {
      ...orderFilter,
      deliveryPartner: deliveryPartner._id,
      deliveryAssignmentStatus: 'ASSIGNED',
    },
    {
      $set: {
        deliveryPartner: null,
        deliveryAssignmentStatus: 'PENDING',
      },
      $addToSet: { rejectedDeliveryPartners: deliveryPartner._id },
      $push: {
        deliveryAssignmentHistory: {
          partner: deliveryPartner._id,
          status: 'REJECTED',
          changedAt: new Date(),
          ...(reason ? { reason } : {}),
        },
      },
    },
    { new: true, runValidators: true },
  )

  if (rejectedAssignedOrder) {
    await releaseDeliveryAssignmentCount(deliveryPartner._id)
    return assignDeliveryPartner(rejectedAssignedOrder._id)
  }

  const rejectedPendingOrder = await Order.findOneAndUpdate(
    {
      ...orderFilter,
      deliveryPartner: null,
      deliveryAssignmentStatus: 'PENDING',
      rejectedDeliveryPartners: { $ne: deliveryPartner._id },
    },
    {
      $addToSet: { rejectedDeliveryPartners: deliveryPartner._id },
      $push: {
        deliveryAssignmentHistory: {
          partner: deliveryPartner._id,
          status: 'REJECTED',
          changedAt: new Date(),
          ...(reason ? { reason } : {}),
        },
      },
    },
    { new: true, runValidators: true },
  )

  if (!rejectedPendingOrder) {
    const error = new Error('Assignment is no longer available to reject')
    error.statusCode = 409
    throw error
  }
  return assignDeliveryPartner(rejectedPendingOrder._id)
}

const updateDeliveryOrderStatus = async (orderId, nextStatus, actor) => {
  assertDeliveryPartnerOperational(actor)

  const order = await Order.findById(orderId)

  if (!order) {
    const error = new Error('Order not found')
    error.statusCode = 404
    throw error
  }

  const expectedAssignmentStatus = {
    [ORDER_STATUS.PICKED_UP]: 'ACCEPTED',
    [ORDER_STATUS.OUT_FOR_DELIVERY]: 'PICKED_UP',
    [ORDER_STATUS.DELIVERED]: 'OUT_FOR_DELIVERY',
  }[nextStatus]
  if (order.deliveryAssignmentStatus !== expectedAssignmentStatus) {
    const error = new Error('Accept the delivery assignment before updating its delivery status')
    error.statusCode = 409
    throw error
  }

  return applyStatusTransition(order, nextStatus, actor)
}

const getAdminOrders = async (query) => {
  const safePage = Number(query.page) > 0 ? Number(query.page) : 1
  const safeLimit = Number(query.limit) > 0 ? Number(query.limit) : 10
  const skip = (safePage - 1) * safeLimit

  const filter = {}
  if (Object.values(ORDER_STATUS).includes(query.status)) filter.status = query.status
  if (query.search) {
    if (mongoose.Types.ObjectId.isValid(query.search)) {
      filter._id = new mongoose.Types.ObjectId(query.search)
    } else {
      filter._id = null
    }
  }

  const [data, total] = await Promise.all([
    Order.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .populate('customer', 'firstName lastName email')
      .populate('restaurant', 'name')
      .populate('deliveryPartner', 'firstName lastName email'),
    Order.countDocuments(filter),
  ])

  return {
    data,
    pagination: buildPagination(safePage, safeLimit, total),
  }
}

const getAdminTransactions = async (query) => {
  const safePage = Number(query.page) > 0 ? Number(query.page) : 1
  const safeLimit = Number(query.limit) > 0 ? Number(query.limit) : 10
  const skip = (safePage - 1) * safeLimit

  const filter = {
    'payment.status': { $in: [PAYMENT_STATUS.PAID, PAYMENT_STATUS.REFUNDED] },
  }

  const [data, total] = await Promise.all([
    Order.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .select('payment pricing status createdAt customer restaurant')
      .populate('customer', 'firstName lastName email')
      .populate('restaurant', 'name'),
    Order.countDocuments(filter),
  ])

  return {
    data,
    pagination: buildPagination(safePage, safeLimit, total),
  }
}

const getRestaurantDashboard = async (ownerId) => {
  const restaurant = await Restaurant.findOne({ owner: ownerId })

  if (!restaurant) {
    const error = new Error('Restaurant not found for owner')
    error.statusCode = 404
    throw error
  }

  if (restaurant.approvalStatus !== APPROVAL_STATUS.APPROVED || !restaurant.isActive) {
    const error = new Error('Restaurant approval pending. Operations are disabled until admin approval.')
    error.statusCode = 403
    throw error
  }

  const start = new Date()
  start.setHours(0, 0, 0, 0)

  const [todayOrders, totalOrders, pendingOrders, completedOrders, totalFoodItems, todayRevenueAgg] = await Promise.all([
    Order.countDocuments({ restaurant: restaurant._id, createdAt: { $gte: start } }),
    Order.countDocuments({ restaurant: restaurant._id }),
    Order.countDocuments({
      restaurant: restaurant._id,
      status: { $in: [ORDER_STATUS.PLACED, ORDER_STATUS.ACCEPTED, ORDER_STATUS.PREPARING] },
    }),
    Order.countDocuments({
      restaurant: restaurant._id,
      status: ORDER_STATUS.DELIVERED,
    }),
    FoodItem.countDocuments({ restaurant: restaurant._id }),
    Order.aggregate([
      {
        $match: {
          restaurant: restaurant._id,
          createdAt: { $gte: start },
          status: ORDER_STATUS.DELIVERED,
        },
      },
      {
        $group: {
          _id: null,
          total: { $sum: '$pricing.grandTotal' },
        },
      },
    ]),
  ])

  return {
    todayOrders,
    totalOrders,
    todayRevenue: todayRevenueAgg[0]?.total || 0,
    pendingOrders,
    completedOrders,
    totalFoodItems,
  }
}

const getDeliveryDashboard = async (deliveryPartnerId) => {
  const deliveryPartner = await User.findById(deliveryPartnerId).lean()
  assertDeliveryPartnerOperational(deliveryPartner)

  const availableFilter = pincodeDeliveryAssignment.buildAvailableOrderFilter(
    deliveryPartner?.deliveryProfile?.serviceablePincodes || [],
    deliveryPartnerId,
  )

  const [availableOrders, assignedOrders, completedDeliveries] = await Promise.all([
    Order.countDocuments(availableFilter),
    Order.countDocuments({
      deliveryPartner: deliveryPartnerId,
      status: { $in: [ORDER_STATUS.READY_FOR_PICKUP, ORDER_STATUS.PICKED_UP, ORDER_STATUS.OUT_FOR_DELIVERY] },
    }),
    Order.countDocuments({
      deliveryPartner: deliveryPartnerId,
      status: ORDER_STATUS.DELIVERED,
    }),
  ])

  return {
    availableOrders,
    assignedOrders,
    completedDeliveries,
  }
}

const getAdminDashboard = async () => {
  const [
    totalCustomers,
    totalRestaurants,
    approvedRestaurants,
    totalDeliveryPartners,
    approvedDeliveryPartners,
    totalOrders,
    completedOrders,
    cancelledOrders,
    pendingRestaurantApprovals,
    pendingDeliveryPartnerApprovals,
    revenueAgg,
  ] = await Promise.all([
    User.countDocuments({ role: ROLES.CUSTOMER }),
    Restaurant.countDocuments({}),
    Restaurant.countDocuments({ approvalStatus: APPROVAL_STATUS.APPROVED }),
    User.countDocuments({ role: ROLES.DELIVERY_PARTNER }),
    User.countDocuments({ role: ROLES.DELIVERY_PARTNER, isApproved: APPROVAL_STATUS.APPROVED }),
    Order.countDocuments({}),
    Order.countDocuments({ status: ORDER_STATUS.DELIVERED }),
    Order.countDocuments({ status: { $in: [ORDER_STATUS.CANCELLED, ORDER_STATUS.REJECTED] } }),
    Restaurant.countDocuments({ approvalStatus: APPROVAL_STATUS.PENDING }),
    User.countDocuments({ role: ROLES.DELIVERY_PARTNER, isApproved: APPROVAL_STATUS.PENDING }),
    Order.aggregate([
      { $match: { status: ORDER_STATUS.DELIVERED } },
      { $group: { _id: null, totalRevenue: { $sum: '$pricing.grandTotal' } } },
    ]),
  ])

  return {
    totalCustomers,
    totalRestaurants,
    approvedRestaurants,
    totalDeliveryPartners,
    approvedDeliveryPartners,
    totalOrders,
    completedOrders,
    cancelledOrders,
    totalRevenue: revenueAgg[0]?.totalRevenue || 0,
    pendingRestaurantApprovals,
    pendingDeliveryPartnerApprovals,
  }
}

module.exports = {
  createOrder,
  getCustomerOrders,
  getOrderByIdForUser,
  cancelOrder,
  getRestaurantOrders,
  updateRestaurantOrderStatus,
  getDeliveryAvailableOrders,
  getDeliveryAssignedOrders,
  deliveryAcceptOrder,
  rejectDeliveryAssignment,
  retryPendingDeliveryAssignments,
  updateDeliveryOrderStatus,
  getAdminOrders,
  getAdminTransactions,
  getRestaurantDashboard,
  getDeliveryDashboard,
  getAdminDashboard,
}
