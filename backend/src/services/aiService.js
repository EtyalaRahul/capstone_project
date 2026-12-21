const env = require('../config/env')
const { getRefundEvidenceUrl } = require('./cloudinaryService')

const ASSESSMENT_CATEGORIES = [
  'LIKELY_GENUINE',
  'SUSPICIOUS',
  'INCONCLUSIVE',
  'INSUFFICIENT_EVIDENCE',
]

const createServiceError = (message, statusCode) => {
  const error = new Error(message)
  error.statusCode = statusCode
  return error
}

const parseTimestamp = (value, label) => {
  if (typeof value !== 'string' || !Number.isFinite(Date.parse(value))) {
    throw createServiceError(`AI service returned an invalid ${label}`, 502)
  }
  return new Date(value)
}

const validateImageResponse = (result) => {
  if (
    !result
    || !ASSESSMENT_CATEGORIES.includes(result.category)
    || typeof result.explanation !== 'string'
    || !result.explanation.trim()
    || result.explanation.length > 5000
    || !Array.isArray(result.evidence_observations)
    || result.evidence_observations.length > 20
    || result.evidence_observations.some((item) => typeof item !== 'string')
    || result.evidence_observations.some((item) => item.length > 1000)
    || typeof result.complaint_relevance !== 'string'
    || !result.complaint_relevance.trim()
    || result.complaint_relevance.length > 2000
    || (result.confidence !== null
      && (!Number.isFinite(result.confidence) || result.confidence < 0 || result.confidence > 1))
    || !Number.isInteger(result.ai_generated_score)
    || result.ai_generated_score < 0
    || result.ai_generated_score > 100
    || !['LIKELY_AI_GENERATED', 'LIKELY_NOT_AI_GENERATED', 'INCONCLUSIVE']
      .includes(result.ai_generated_verdict)
    || typeof result.model !== 'string'
    || !result.model.trim()
    || result.model.length > 100
  ) {
    throw createServiceError('AI service returned an invalid image analysis', 502)
  }
  return {
    ...result,
    analyzed_at: parseTimestamp(result.analyzed_at, 'analysis timestamp'),
  }
}

const validateCustomerSupportResponse = (result) => {
  if (
    !result
    || typeof result.answer !== 'string'
    || !result.answer.trim()
    || result.answer.length > 5000
  ) {
    throw createServiceError('AI service returned an invalid customer support response', 502)
  }
  return { assistant_message: result.answer }
}

const requestAiService = async (path, payload, method = 'POST') => {
  let serviceUrl
  try {
    serviceUrl = new URL(env.aiServiceBaseUrl)
  } catch {
    throw createServiceError('AI_SERVICE_BASE_URL must be a valid absolute URL', 503)
  }
  const isLoopback = ['localhost', '127.0.0.1', '[::1]'].includes(serviceUrl.hostname)
  if (
    (serviceUrl.protocol !== 'https:' && !(serviceUrl.protocol === 'http:' && isLoopback))
    || serviceUrl.username
    || serviceUrl.password
    || serviceUrl.search
    || serviceUrl.hash
  ) {
    throw createServiceError(
      'AI_SERVICE_BASE_URL must use HTTPS except for a local loopback service',
      503,
    )
  }
  const baseUrl = serviceUrl.toString().replace(/\/+$/, '')
  for (let attempt = 0; attempt < 2; attempt += 1) {
    let response
    try {
      response = await fetch(`${baseUrl}${path}`, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        ...(method === 'GET' ? {} : { body: JSON.stringify(payload) }),
        signal: AbortSignal.timeout(env.aiServiceTimeoutMs),
      })
    } catch (error) {
      const timedOut = error.name === 'TimeoutError' || error.name === 'AbortError'
      if (attempt === 0 && !timedOut) continue
      throw createServiceError(
        timedOut ? 'AI service request timed out' : 'AI service could not be reached',
        timedOut ? 504 : 502,
      )
    }

    if (!response.ok) {
      throw createServiceError(
        `AI service returned status ${response.status}`,
        response.status === 429
          ? 503
          : [502, 503, 504].includes(response.status)
            ? response.status
            : 502,
      )
    }

    try {
      return await response.json()
    } catch {
      throw createServiceError('AI service returned invalid JSON', 502)
    }
  }

  throw createServiceError('AI service request failed', 502)
}

const customerSupportChat = async ({ question, orderContext, conversation }) => (
  validateCustomerSupportResponse(
    await requestAiService('/ask', {
      question,
      order_context: orderContext,
      conversation,
    }),
  )
)

const analyzeRefundEvidence = async (claim) => {
  const evidence = (claim.evidence || [])
    .filter((item) => item.accessType === 'authenticated' && item.publicId && item.format)
    .slice(-3)
  if (!evidence.length) {
    return {
      category: 'INCONCLUSIVE',
      explanation: 'No securely accessible private evidence images are available for AI analysis.',
      evidence_observations: [],
      complaint_relevance: 'A human reviewer should compare the complaint with available evidence.',
      confidence: null,
      ai_generated_score: null,
      ai_generated_verdict: 'INCONCLUSIVE',
      model: 'not-analyzed',
      analyzed_at: new Date(),
    }
  }

  const result = await requestAiService('/api/ai/image/analyze', {
    claim_id: claim._id.toString(),
    reason: claim.reason,
    complaint: claim.complaint,
    images: evidence.map((item) => ({
      secure_url: getRefundEvidenceUrl(item),
    })),
  })
  return validateImageResponse(result)
}

module.exports = {
  customerSupportChat,
  analyzeRefundEvidence,
  requestAiService,
  validateCustomerSupportResponse,
  validateImageResponse,
}
