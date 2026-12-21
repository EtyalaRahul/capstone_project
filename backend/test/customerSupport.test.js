const test = require('node:test')
const assert = require('node:assert/strict')

process.env.MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost/test'
process.env.PORT = process.env.PORT || '3000'
process.env.JWT_SECRET_KEY = process.env.JWT_SECRET_KEY || 'test-secret'
process.env.CLOUDINARY_CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME || 'test-cloud'
process.env.CLOUDINARY_API_KEY = process.env.CLOUDINARY_API_KEY || 'test-key'
process.env.CLOUDINARY_API_SECRET = process.env.CLOUDINARY_API_SECRET || 'test-secret'
process.env.AI_SERVICE_BASE_URL = 'http://127.0.0.1:8000'

const Order = require('../src/models/Order')
const SupportIssue = require('../src/models/SupportIssue')
const {
  validateCustomerSupportChat,
  validateCustomerSupportIssueImage,
} = require('../src/validators/customerSupportValidator')
const customerSupportServiceModule = require('../src/services/customerSupportService')
const { getCustomerSupportReply, createSupportIssue } = customerSupportServiceModule
const cloudinaryService = require('../src/services/cloudinaryService')
const customerSupportController = require('../src/controllers/customerSupportController')

test('customer support validator rejects empty and oversized messages', () => {
  assert.equal(validateCustomerSupportChat({
    body: { message: 'Where is my order?' },
  }).isValid, true)
  assert.equal(validateCustomerSupportChat({
    body: { message: 'x'.repeat(1001) },
  }).isValid, false)
  assert.equal(validateCustomerSupportChat({
    body: {
      message: 'Where is my order?',
      conversation: [{ role: 'unknown', content: 'Hi' }],
    },
  }).isValid, false)
  assert.equal(validateCustomerSupportIssueImage({
    file: { mimetype: 'image/png' },
    body: { caption: 'Here is my issue' },
  }).isValid, true)
  assert.equal(validateCustomerSupportIssueImage({
    body: {},
  }).isValid, false)
})

test('customer support controller forwards the request body to its service', async (t) => {
  const requestBody = { message: 'Hello', conversation: [] }
  const customerId = 'customer-id'
  let receivedArguments
  t.mock.method(customerSupportServiceModule, 'getCustomerSupportReply', async (...args) => {
    receivedArguments = args
    return { assistant_message: 'Hi!' }
  })

  const response = {
    statusCode: null,
    payload: null,
    status(statusCode) {
      this.statusCode = statusCode
      return this
    },
    json(payload) {
      this.payload = payload
      return this
    },
  }

  await customerSupportController.chat(
    { user: { _id: customerId }, body: requestBody },
    response,
    (error) => { throw error },
  )

  assert.deepEqual(receivedArguments, [customerId, requestBody])
  assert.equal(response.statusCode, 200)
  assert.equal(response.payload.data.assistant_message, 'Hi!')
})

test('support image upload stores a private image reference under the signed-in customer', async (t) => {
  const customerId = 'customer-id'
  const file = { buffer: Buffer.from('image bytes') }
  const createdAt = new Date('2026-11-26T08:00:00.000Z')
  let savedIssue

  t.mock.method(cloudinaryService, 'uploadAuthenticatedImageToCloudinary', async (buffer, folder) => {
    assert.equal(buffer, file.buffer)
    assert.equal(folder, 'support-issues')
    return { public_id: 'support-issues/image-1', format: 'png' }
  })
  t.mock.method(SupportIssue, 'create', async (payload) => {
    savedIssue = payload
    return {
      _id: 'issue-id',
      caption: payload.caption,
      createdAt,
      image: payload.image,
    }
  })
  t.mock.method(cloudinaryService, 'getAuthenticatedImageUrl', (image) => {
    assert.equal(image.publicId, 'support-issues/image-1')
    return 'https://cloudinary.example/private-image'
  })

  const issue = await createSupportIssue(customerId, file, 'Please check this')

  assert.equal(savedIssue.customer, customerId)
  assert.equal(savedIssue.caption, 'Please check this')
  assert.deepEqual(savedIssue.image, {
    publicId: 'support-issues/image-1',
    format: 'png',
    accessType: 'authenticated',
  })
  assert.equal(issue._id, 'issue-id')
  assert.equal(issue.image.url, 'https://cloudinary.example/private-image')
})

test('image upload controller associates the issue with the authenticated customer', async (t) => {
  const customerId = 'customer-id'
  const file = { buffer: Buffer.from('image bytes') }
  let receivedArguments
  t.mock.method(customerSupportServiceModule, 'createSupportIssue', async (...args) => {
    receivedArguments = args
    return { image: { url: 'https://cloudinary.example/private-image' } }
  })

  const response = {
    statusCode: null,
    payload: null,
    status(statusCode) {
      this.statusCode = statusCode
      return this
    },
    json(payload) {
      this.payload = payload
      return this
    },
  }

  await customerSupportController.uploadIssueImage(
    { user: { _id: customerId }, file, body: { caption: ' Check this ' } },
    response,
    (error) => { throw error },
  )

  assert.deepEqual(receivedArguments, [customerId, file, 'Check this'])
  assert.equal(response.statusCode, 201)
})

test('customer support forwards only the authenticated customer’s order details', async (t) => {
  const customerId = 'customer-id'
  let queryFilter
  const query = {
    sort() { return this },
    limit() { return this },
    populate() { return this },
    select() { return this },
    lean: async () => [{
      _id: { toString: () => 'abc123456789' },
      status: 'OUT_FOR_DELIVERY',
      createdAt: new Date('2026-11-26T08:00:00.000Z'),
      restaurant: { name: 'Test Restaurant' },
      items: [{ name: 'Soup', quantity: 1, price: 250 }],
      pricing: { grandTotal: 290 },
      payment: { method: 'UPI', status: 'PAID' },
      statusHistory: [{ status: 'OUT_FOR_DELIVERY', changedAt: new Date('2026-11-26T08:30:00Z') }],
      deliveryAddress: { street: 'Private customer address' },
    }],
  }
  t.mock.method(Order, 'find', (filter) => {
    queryFilter = filter
    return query
  })

  const originalFetch = global.fetch
  let requestBody
  global.fetch = async (_url, options) => {
    requestBody = JSON.parse(options.body)
    return Response.json({
      question: requestBody.question,
      answer: 'I can help with that.',
    })
  }
  t.after(() => {
    global.fetch = originalFetch
  })

  const response = await getCustomerSupportReply(customerId, {
    message: '  Where is my order?  ',
    conversation: [{ role: 'customer', content: 'I placed an order.' }],
  })
  assert.equal(queryFilter.customer, customerId)
  assert.equal(requestBody.question, 'Where is my order?')
  assert.equal(requestBody.order_context[0].order_ref, '23456789')
  assert.equal(requestBody.order_context[0].status, 'OUT_FOR_DELIVERY')
  assert.equal(requestBody.order_context[0].restaurant, 'Test Restaurant')
  assert.equal(requestBody.order_context[0].items[0].unit_price, 250)
  assert.equal(requestBody.order_context[0].payment_status, 'PAID')
  assert.equal(requestBody.conversation[0].content, 'I placed an order.')
  assert.equal(JSON.stringify(requestBody).includes('Private customer address'), false)
  assert.equal(response.assistant_message, 'I can help with that.')
})
