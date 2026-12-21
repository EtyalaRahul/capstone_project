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
const RefundClaim = require('../src/models/RefundClaim')
const Notification = require('../src/models/Notification')
const refundService = require('../src/services/refundService')

test('a refund claim is created without a refund assistant conversation', async (t) => {
  const orderId = new mongoose.Types.ObjectId()
  const foodItemId = new mongoose.Types.ObjectId()
  const claim = {
    _id: new mongoose.Types.ObjectId(),
    evidence: [],
    save: async () => {},
  }
  let createdPayload

  t.mock.method(Order, 'findOne', async () => ({
    _id: orderId,
    restaurant: new mongoose.Types.ObjectId(),
    items: [{ foodItem: foodItemId }],
  }))
  t.mock.method(RefundClaim, 'create', async (payload) => {
    createdPayload = payload
    return claim
  })
  t.mock.method(Notification, 'create', async () => ({}))

  const result = await refundService.createClaim('customer-id', {
    orderId,
    foodItemId: foodItemId.toString(),
    reason: 'DAMAGED_FOOD',
    complaint: 'The food was damaged.',
  })

  assert.equal('conversation' in createdPayload, false)
  assert.equal('conversation' in result, false)
  assert.equal(RefundClaim.schema.path('conversation'), undefined)
})

test('an uploaded image is assessed and queued for admin review', async (t) => {
  const claim = {
    _id: new mongoose.Types.ObjectId(),
    reason: 'DAMAGED_FOOD',
    complaint: 'The food was damaged.',
    status: 'PENDING_AI',
    evidence: [],
    aiAssessment: { verificationStatus: 'NOT_STARTED' },
    save: async () => {},
  }
  const originalFetch = global.fetch
  global.fetch = async () => Response.json({
    category: 'SUSPICIOUS',
    explanation: 'Image origin is uncertain.',
    evidence_observations: ['Image needs human review.'],
    complaint_relevance: 'The image may show the reported issue.',
    confidence: 0.7,
    ai_generated_score: 82,
    ai_generated_verdict: 'LIKELY_AI_GENERATED',
    model: 'qwen/qwen3.8-27b',
    analyzed_at: new Date().toISOString(),
  })
  t.after(() => {
    global.fetch = originalFetch
  })
  t.mock.method(RefundClaim, 'findOne', async () => claim)
  t.mock.method(Notification, 'create', async () => ({}))

  const result = await refundService.addEvidence('claim-id', 'customer-id', [{
    public_id: 'refund-evidence/photo',
    format: 'jpg',
  }])

  assert.equal(result.status, 'READY_FOR_HUMAN_REVIEW')
  assert.equal('conversation' in result, false)
  assert.equal('aiAssessment' in result, false)

  const adminResult = refundService.prepareClaimForResponse(claim)
  assert.equal(adminResult.aiAssessment.aiGeneratedScore, 82)
  assert.equal(adminResult.aiAssessment.aiGeneratedVerdict, 'LIKELY_AI_GENERATED')
})
