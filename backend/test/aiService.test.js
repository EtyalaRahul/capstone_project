const test = require('node:test')
const assert = require('node:assert/strict')

process.env.MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost/test'
process.env.PORT = process.env.PORT || '3000'
process.env.JWT_SECRET_KEY = process.env.JWT_SECRET_KEY || 'test-secret'
process.env.CLOUDINARY_CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME || 'test-cloud'
process.env.CLOUDINARY_API_KEY = process.env.CLOUDINARY_API_KEY || 'test-key'
process.env.CLOUDINARY_API_SECRET = process.env.CLOUDINARY_API_SECRET || 'test-secret'
process.env.AI_SERVICE_BASE_URL = 'http://127.0.0.1:8000'

const aiService = require('../src/services/aiService')

const supportResponse = {
  question: 'Where is order ABCD1234?',
  answer: 'Your order is currently out for delivery.',
}

test('Node rejects malformed FastAPI response payloads', async (t) => {
  const originalFetch = global.fetch
  global.fetch = async () => Response.json({ category: 'APPROVED' })
  t.after(() => {
    global.fetch = originalFetch
  })
  await assert.rejects(
    aiService.analyzeRefundEvidence({
      _id: { toString: () => '64b000000000000000000001' },
      reason: 'DAMAGED_FOOD',
      complaint: 'The food was damaged.',
      evidence: [{
        accessType: 'authenticated',
        publicId: 'refund-evidence/test',
        format: 'jpg',
      }],
    }),
    (error) => error.statusCode === 502,
  )
})

test('Node accepts Qwen refund evidence scores and sends private image URLs', async (t) => {
  const originalFetch = global.fetch
  const analyzedAt = new Date().toISOString()
  let requestBody
  global.fetch = async (_url, options) => {
    requestBody = JSON.parse(options.body)
    return Response.json({
      category: 'SUSPICIOUS',
      explanation: 'Visual evidence needs human review.',
      evidence_observations: ['Image source is uncertain.'],
      complaint_relevance: 'The complaint is not clearly visible.',
      confidence: 0.6,
      ai_generated_score: 78,
      ai_generated_verdict: 'LIKELY_AI_GENERATED',
      model: 'qwen/qwen3.8-27b',
      analyzed_at: analyzedAt,
    })
  }
  t.after(() => {
    global.fetch = originalFetch
  })

  const result = await aiService.analyzeRefundEvidence({
    _id: { toString: () => '64b000000000000000000001' },
    reason: 'DAMAGED_FOOD',
    complaint: 'The food was damaged.',
    evidence: [{
      accessType: 'authenticated',
      publicId: 'refund-evidence/test',
      format: 'jpg',
    }],
  })

  assert.equal(requestBody.images.length, 1)
  const imageUrl = new URL(requestBody.images[0].secure_url)
  assert.equal(imageUrl.hostname, 'api.cloudinary.com')
  assert.equal(imageUrl.searchParams.has('signature'), true)
  assert.equal(imageUrl.searchParams.has('expires_at'), true)
  assert.equal(result.ai_generated_score, 78)
  assert.equal(result.ai_generated_verdict, 'LIKELY_AI_GENERATED')
  assert.equal(result.model, 'qwen/qwen3.8-27b')
})

test('Node-to-FastAPI customer support sends verified order details and returns the AI answer', async (t) => {
  const originalFetch = global.fetch
  let requestUrl
  let requestOptions
  global.fetch = async (url, options) => {
    requestUrl = url
    requestOptions = options
    return Response.json(supportResponse)
  }
  t.after(() => {
    global.fetch = originalFetch
  })

  const result = await aiService.customerSupportChat({
    question: 'Where is order ABCD1234?',
    orderContext: [{ order_ref: 'ABCD1234', status: 'OUT_FOR_DELIVERY' }],
    conversation: [{ role: 'customer', content: 'I placed an order.' }],
  })

  assert.equal(requestUrl, 'http://127.0.0.1:8000/ask')
  assert.equal(requestOptions.headers.Authorization, undefined)
  assert.deepEqual(JSON.parse(requestOptions.body), {
    question: 'Where is order ABCD1234?',
    order_context: [{ order_ref: 'ABCD1234', status: 'OUT_FOR_DELIVERY' }],
    conversation: [{ role: 'customer', content: 'I placed an order.' }],
  })
  assert.equal(result.assistant_message, supportResponse.answer)
})

test('Node retries transient connection failures once', async (t) => {
  const originalFetch = global.fetch
  let calls = 0
  global.fetch = async () => {
    calls += 1
    if (calls === 1) throw new TypeError('connection reset')
    return Response.json({ status: 'ok' })
  }
  t.after(() => {
    global.fetch = originalFetch
  })

  const result = await aiService.requestAiService('/ask', {})
  assert.equal(calls, 2)
  assert.equal(result.status, 'ok')
})

test('Node does not retry application-level FastAPI errors', async (t) => {
  const originalFetch = global.fetch
  let calls = 0
  global.fetch = async () => {
    calls += 1
    return new Response(null, { status: 503 })
  }
  t.after(() => {
    global.fetch = originalFetch
  })

  await assert.rejects(
    aiService.requestAiService('/ask', {}),
    (error) => error.statusCode === 503,
  )
  assert.equal(calls, 1)
})

test('Node refuses non-local HTTP AI service URLs', async (t) => {
  const originalFetch = global.fetch
  const env = require('../src/config/env')
  const originalBaseUrl = env.aiServiceBaseUrl
  env.aiServiceBaseUrl = 'http://ai-service.internal:8000'
  global.fetch = async () => {
    throw new Error('fetch must not be called')
  }
  t.after(() => {
    env.aiServiceBaseUrl = originalBaseUrl
    global.fetch = originalFetch
  })

  await assert.rejects(
    aiService.requestAiService('/ask', {}),
    (error) => error.statusCode === 503,
  )
})

test('Node reports AI service timeouts explicitly', async (t) => {
  const originalFetch = global.fetch
  global.fetch = async () => {
    const error = new Error('timeout')
    error.name = 'TimeoutError'
    throw error
  }
  t.after(() => {
    global.fetch = originalFetch
  })

  await assert.rejects(
    aiService.requestAiService('/api/ai/chat/start', {}),
    (error) => error.statusCode === 504,
  )
})
