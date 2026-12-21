const test = require('node:test')
const assert = require('node:assert/strict')
const mongoose = require('mongoose')

process.env.MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost/test'
process.env.PORT = process.env.PORT || '3000'
process.env.JWT_SECRET_KEY = process.env.JWT_SECRET_KEY || 'test-secret'
process.env.CLOUDINARY_CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME || 'test-cloud'
process.env.CLOUDINARY_API_KEY = process.env.CLOUDINARY_API_KEY || 'test-key'
process.env.CLOUDINARY_API_SECRET = process.env.CLOUDINARY_API_SECRET || 'test-secret'
process.env.AI_SERVICE_BASE_URL = 'http://127.0.0.1:8000'

const Order = require('../src/models/Order')
const User = require('../src/models/User')
const Notification = require('../src/models/Notification')
const orderService = require('../src/services/orderService')

const deliveryPartner = {
  _id: new mongoose.Types.ObjectId(),
  role: 'DELIVERY_PARTNER',
  isActive: true,
  isApproved: 'APPROVED',
  deliveryProfile: {
    isAvailable: true,
    serviceablePincodes: ['520001', '520002'],
  },
}

test('available delivery orders are filtered by the partner service PIN codes', async (t) => {
  let receivedFilter
  const query = {
    select() { return this },
    sort() { return this },
    skip() { return this },
    limit() { return this },
    populate() { return this },
    then(resolve, reject) {
      return Promise.resolve([]).then(resolve, reject)
    },
  }
  t.mock.method(Order, 'find', (filter) => {
    receivedFilter = filter
    return query
  })
  t.mock.method(Order, 'countDocuments', async () => 0)

  const result = await orderService.getDeliveryAvailableOrders(
    { page: 1, limit: 10 },
    deliveryPartner,
  )

  assert.equal(receivedFilter.status, 'READY_FOR_PICKUP')
  assert.deepEqual(receivedFilter.$or[0].deliveryPartner, { $ne: null })
  assert.equal(receivedFilter.$or[0].deliveryAssignmentStatus, 'ASSIGNED')
  assert.deepEqual(
    receivedFilter.$or[0].rejectedDeliveryPartners,
    { $ne: deliveryPartner._id },
  )
  assert.deepEqual(
    receivedFilter.$or[1]['deliveryAddress.postalCode'].$in.slice(0, 2),
    ['520001', '520002'],
  )
  assert.equal(
    receivedFilter.$or[1]['deliveryAddress.postalCode'].$in[2].test(' 520001 '),
    true,
  )
  assert.deepEqual(
    receivedFilter.$or[1].rejectedDeliveryPartners,
    { $ne: deliveryPartner._id },
  )
  assert.deepEqual(result.data, [])
  assert.equal(result.pagination.total, 0)
})

test('delivery dashboard counts all unaccepted orders in the partner service area', async (t) => {
  const countFilters = []
  t.mock.method(User, 'findById', () => ({
    lean: async () => deliveryPartner,
  }))
  t.mock.method(Order, 'countDocuments', async (filter) => {
    countFilters.push(filter)
    return 0
  })

  await orderService.getDeliveryDashboard(deliveryPartner._id)

  assert.equal(countFilters[0].status, 'READY_FOR_PICKUP')
  assert.deepEqual(countFilters[0].$or[0].deliveryPartner, { $ne: null })
  assert.deepEqual(
    countFilters[0].$or[0]['deliveryAddress.postalCode'].$in.slice(0, 2),
    ['520001', '520002'],
  )
  assert.deepEqual(countFilters[0].$or[1].deliveryPartner, null)
})

test('a delivery partner can atomically claim a pending order in their service area', async (t) => {
  const orderId = '64b000000000000000000001'
  const orderCalls = []
  const acceptedOrder = { _id: new mongoose.Types.ObjectId(orderId) }
  let reservationFilter
  let reservationUpdate

  t.mock.method(Order, 'findOneAndUpdate', async (filter, update) => {
    orderCalls.push({ filter, update })
    return orderCalls.length === 1 ? null : acceptedOrder
  })
  t.mock.method(Order, 'findById', async () => ({
    status: 'READY_FOR_PICKUP',
    deliveryPartner: null,
    deliveryAssignmentStatus: 'PENDING',
  }))
  t.mock.method(User, 'findOneAndUpdate', async (filter, update) => {
    reservationFilter = filter
    reservationUpdate = update
    return { _id: deliveryPartner._id }
  })
  t.mock.method(Notification, 'updateMany', async () => ({ modifiedCount: 0 }))

  const result = await orderService.deliveryAcceptOrder(orderId, deliveryPartner)

  assert.equal(result, acceptedOrder)
  assert.deepEqual(reservationFilter['deliveryProfile.serviceablePincodes'], {
    $in: ['520001', '520002'],
  })
  assert.deepEqual(reservationUpdate.$inc, {
    'deliveryProfile.activeAssignmentCount': 1,
    'deliveryProfile.assignmentSelectionVersion': 1,
  })
  assert.deepEqual(
    orderCalls[1].filter['deliveryAddress.postalCode'].$in.slice(0, 2),
    ['520001', '520002'],
  )
  assert.equal(
    orderCalls[1].filter['deliveryAddress.postalCode'].$in[2].test(' 520001 '),
    true,
  )
  assert.equal(orderCalls[1].update.$set.deliveryAssignmentStatus, 'ACCEPTED')
  assert.deepEqual(
    orderCalls[1].update.$push.deliveryAssignmentHistory.$each.map((entry) => entry.status),
    ['ASSIGNED', 'ACCEPTED'],
  )
})

test('a matching delivery partner can atomically claim an unaccepted offer assigned to another partner', async (t) => {
  const orderId = '64b000000000000000000002'
  const originalPartnerId = new mongoose.Types.ObjectId()
  const orderCalls = []
  const acceptedOrder = { _id: new mongoose.Types.ObjectId(orderId) }
  const originalOrder = {
    _id: acceptedOrder._id,
    status: 'READY_FOR_PICKUP',
    deliveryPartner: originalPartnerId,
    deliveryAssignmentStatus: 'ASSIGNED',
  }
  const releasedPartners = []

  t.mock.method(Order, 'findOneAndUpdate', async (filter, update) => {
    orderCalls.push({ filter, update })
    return orderCalls.length === 3 ? acceptedOrder : null
  })
  t.mock.method(Order, 'findById', async () => originalOrder)
  t.mock.method(User, 'findOneAndUpdate', async () => ({ _id: deliveryPartner._id }))
  t.mock.method(User, 'updateOne', async (filter) => {
    releasedPartners.push(filter._id)
  })
  t.mock.method(Notification, 'updateMany', async () => ({ modifiedCount: 0 }))

  const result = await orderService.deliveryAcceptOrder(orderId, deliveryPartner)

  assert.equal(result, acceptedOrder)
  assert.equal(orderCalls.length, 3)
  assert.equal(orderCalls[2].filter.deliveryPartner, originalPartnerId)
  assert.equal(orderCalls[2].filter.deliveryAssignmentStatus, 'ASSIGNED')
  assert.deepEqual(orderCalls[2].filter.rejectedDeliveryPartners, { $ne: deliveryPartner._id })
  assert.equal(orderCalls[2].update.$set.deliveryPartner, deliveryPartner._id)
  assert.equal(orderCalls[2].update.$set.deliveryAssignmentStatus, 'ACCEPTED')
  assert.deepEqual(
    orderCalls[2].update.$push.deliveryAssignmentHistory.$each.map((entry) => entry.status),
    ['ASSIGNED', 'ACCEPTED'],
  )
  assert.deepEqual(releasedPartners, [originalPartnerId])
})
