const test = require('node:test')
const assert = require('node:assert/strict')
const mongoose = require('mongoose')
const Order = require('../src/models/Order')
const Restaurant = require('../src/models/Restaurant')
const FoodItem = require('../src/models/FoodItem')
const Notification = require('../src/models/Notification')
const { createOrderValidator } = require('../src/validators/orderValidator')
const orderService = require('../src/services/orderService')

test('order validator and model accept UPI as a payment method', () => {
  const restaurantId = new mongoose.Types.ObjectId().toString()
  const foodItemId = new mongoose.Types.ObjectId().toString()
  const request = {
    body: {
      restaurantId,
      items: [{ foodItem: foodItemId, quantity: 1 }],
      deliveryAddress: {
        label: 'Home',
        street: '1 Main Street',
        city: 'Bengaluru',
        state: 'Karnataka',
        postalCode: ' 560001 ',
      },
      paymentMethod: 'UPI',
    },
  }

  assert.equal(createOrderValidator(request).isValid, true)
  assert.ok(Order.schema.path('payment.method').enumValues.includes('UPI'))
  assert.equal(Order.schema.path('deliveryAddress.postalCode').options.trim, true)
})

test('UPI orders are marked paid immediately while COD remains pending', async (t) => {
  const restaurantId = new mongoose.Types.ObjectId()
  const customerId = new mongoose.Types.ObjectId()
  const foodItemId = new mongoose.Types.ObjectId()
  const restaurant = {
    _id: restaurantId,
    owner: new mongoose.Types.ObjectId(),
    isActive: true,
    isOpen: true,
    approvalStatus: 'APPROVED',
    minimumOrder: 0,
  }
  const foodItem = {
    _id: foodItemId,
    restaurant: restaurantId,
    name: 'Test dish',
    price: 10,
    isAvailable: true,
  }
  let restaurantLookupCount = 0
  let createdOrder

  t.mock.method(Restaurant, 'findById', () => {
    restaurantLookupCount += 1
    if (restaurantLookupCount === 1) return restaurant
    return { select: () => ({ lean: async () => ({ owner: restaurant.owner }) }) }
  })
  t.mock.method(FoodItem, 'find', async () => [foodItem])
  t.mock.method(Order, 'create', async (order) => {
    createdOrder = order
    return { ...order, _id: new mongoose.Types.ObjectId() }
  })
  t.mock.method(Notification, 'insertMany', async () => [])

  const payload = {
    restaurantId: restaurantId.toString(),
    items: [{ foodItem: foodItemId.toString(), quantity: 1 }],
    deliveryAddress: {
      label: 'Home',
      street: '1 Main Street',
      city: 'Bengaluru',
      state: 'Karnataka',
      postalCode: ' 560001 ',
    },
  }

  await orderService.createOrder({ ...payload, paymentMethod: 'UPI' }, { _id: customerId })
  assert.equal(createdOrder.payment.method, 'UPI')
  assert.equal(createdOrder.payment.status, 'PAID')
  assert.equal(createdOrder.deliveryAddress.postalCode, '560001')

  restaurantLookupCount = 0
  await orderService.createOrder({ ...payload, paymentMethod: 'COD' }, { _id: customerId })
  assert.equal(createdOrder.payment.method, 'COD')
  assert.equal(createdOrder.payment.status, 'PENDING')
})
