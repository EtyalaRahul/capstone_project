const Order = require('../models/Order')
const RefundClaim = require('../models/RefundClaim')
const Notification = require('../models/Notification')
const { analyzeRefundEvidence } = require('./aiService')
const { getRefundEvidenceUrl } = require('./cloudinaryService')
const { recordAuditEvent } = require('./auditService')
const ROLES = require('../constants/roles')

const notifyAdminsOfClaim = (claim, message) => Notification.create({
  recipientRole: ROLES.ADMIN,
  type: 'REFUND_CLAIM_SUBMITTED',
  message,
  resourceId: claim._id,
})

const prepareClaimForResponse = (claim) => {
  const responseClaim = typeof claim.toObject === 'function' ? claim.toObject() : { ...claim }
  responseClaim.evidence = responseClaim.evidence.map((evidence) => ({
    ...evidence,
    url: getRefundEvidenceUrl(evidence),
  }))
  return responseClaim
}

const prepareCustomerClaimForResponse = (claim) => {
  const responseClaim = prepareClaimForResponse(claim)
  delete responseClaim.aiAssessment
  return responseClaim
}

const validateEvidenceUpload = (claim, uploadCount) => {
  if (['APPROVED', 'REJECTED'].includes(claim.status)) {
    const error = new Error('This refund claim is closed')
    error.statusCode = 409
    throw error
  }
  if (claim.evidence.length + uploadCount > 10) {
    const error = new Error('A refund claim can include at most 10 photographs')
    error.statusCode = 422
    throw error
  }
}

const getOwnedClaim = async (claimId, customerId) => {
  const claim = await RefundClaim.findOne({ _id: claimId, customer: customerId })
  if (!claim) {
    const error = new Error('Refund claim not found')
    error.statusCode = 404
    throw error
  }
  return claim
}

const validateOwnedEvidenceUpload = async (claimId, customerId, uploadCount) => {
  const claim = await getOwnedClaim(claimId, customerId)
  validateEvidenceUpload(claim, uploadCount)
}

const populateClaim = (query) => query
  .populate('customer', 'firstName lastName email phone')
  .populate('restaurant', 'name')
  .populate('foodItem', 'name image price')
  .populate('order', 'status createdAt items pricing')
  .populate('decisions.reviewer', 'firstName lastName role')

const isAiServiceUnavailable = (error) => [502, 503, 504].includes(error.statusCode)

const markAiServiceUnavailable = async (claim, error) => {
  claim.status = 'READY_FOR_HUMAN_REVIEW'
  claim.aiAssessment.verificationStatus = 'FAILED'
  await claim.save()
  console.error(`AI service unavailable for refund claim ${claim._id}: ${error.message}`)
}

const responseWithAiStatus = (claim, unavailable) => {
  const response = prepareCustomerClaimForResponse(claim)
  if (unavailable) response.aiStatus = 'UNAVAILABLE'
  return response
}

const createClaim = async (customerId, payload) => {
  const order = await Order.findOne({
    _id: payload.orderId,
    customer: customerId,
    status: 'DELIVERED',
  })
  if (!order) {
    const error = new Error('A delivered order belonging to you is required')
    error.statusCode = 404
    throw error
  }
  const orderItem = order.items.find((item) => item.foodItem.toString() === payload.foodItemId)
  if (!orderItem) {
    const error = new Error('The selected food item is not part of this order')
    error.statusCode = 422
    throw error
  }

  const claim = await RefundClaim.create({
    order: order._id,
    customer: customerId,
    restaurant: order.restaurant,
    foodItem: orderItem.foodItem,
    reason: payload.reason,
    complaint: payload.complaint,
  })
  await notifyAdminsOfClaim(claim, 'A customer submitted a refund claim for human review.')
  return prepareCustomerClaimForResponse(claim)
}

const addEvidence = async (claimId, customerId, uploads) => {
  const claim = await getOwnedClaim(claimId, customerId)
  validateEvidenceUpload(claim, uploads.length)

  claim.evidence.push(...uploads.map((upload) => ({
    url: undefined,
    publicId: upload.public_id,
    format: upload.format,
    accessType: 'authenticated',
  })))
  claim.status = 'PENDING_AI'
  claim.aiAssessment.verificationStatus = 'NOT_STARTED'
  await claim.save()
  await notifyAdminsOfClaim(claim, 'A customer added photographs to a refund claim.')

  try {
    const result = await analyzeRefundEvidence(claim)
    const category = result.category
    claim.aiAssessment = {
      category,
      reasoning: result.explanation.slice(0, 5000),
      observations: result.evidence_observations.slice(0, 20),
      confidence: result.confidence ?? undefined,
      aiGeneratedScore: result.ai_generated_score ?? undefined,
      aiGeneratedVerdict: result.ai_generated_verdict,
      relevance: result.complaint_relevance.slice(0, 2000),
      verificationStatus: 'COMPLETED',
      model: result.model,
      analyzedAt: result.analyzed_at,
    }
    claim.status = 'READY_FOR_HUMAN_REVIEW'
    await claim.save()
  } catch (error) {
    if (!isAiServiceUnavailable(error)) throw error
    await markAiServiceUnavailable(claim, error)
    return responseWithAiStatus(claim, true)
  }
  return prepareCustomerClaimForResponse(claim)
}

const getCustomerClaims = async (customerId) => {
  const claims = await populateClaim(
    RefundClaim.find({ customer: customerId }).sort({ createdAt: -1 }),
  )
  return claims.map(prepareCustomerClaimForResponse)
}

const getTeamClaims = async (query) => {
  const page = Math.max(Number(query.page) || 1, 1)
  const limit = Math.min(Math.max(Number(query.limit) || 20, 1), 100)
  const filter = {}
  if (query.status && RefundClaim.CLAIM_STATUSES.includes(query.status)) filter.status = query.status
  if (query.search) {
    const escapedSearch = query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    filter.$or = [
      { complaint: { $regex: escapedSearch, $options: 'i' } },
      { reason: { $regex: escapedSearch, $options: 'i' } },
    ]
  }

  const [claims, total] = await Promise.all([
    populateClaim(RefundClaim.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit)),
    RefundClaim.countDocuments(filter),
  ])
  return {
    data: claims.map(prepareClaimForResponse),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  }
}

const decideClaim = async (claimId, reviewer, action, remarks) => {
  const statusByAction = {
    APPROVED: 'APPROVED',
    REJECTED: 'REJECTED',
    REQUEST_EVIDENCE: 'NEEDS_MORE_EVIDENCE',
    FLAGGED: 'FLAGGED',
  }
  const status = statusByAction[action]
  const updates = {
    $set: { status },
    $push: {
      decisions: { action, reviewer: reviewer._id, remarks },
    },
  }
  const claim = await RefundClaim.findOneAndUpdate(
    { _id: claimId, status: { $nin: ['APPROVED', 'REJECTED'] } },
    updates,
    { new: true, runValidators: true },
  )
  if (!claim) {
    const error = new Error('Refund claim not found or already finalized')
    error.statusCode = 409
    throw error
  }

  await recordAuditEvent({
    actor: reviewer._id,
    action: `REFUND_CLAIM_${action}`,
    entityType: 'REFUND_CLAIM',
    entityId: claim._id,
    details: { status: claim.status, remarks },
  })
  await Notification.create({
    recipient: claim.customer,
    type: 'REFUND_UPDATE',
    message: `There is an update to your refund claim: ${claim.status}.`,
    resourceId: claim._id,
  })
  return prepareClaimForResponse(claim)
}

const getTeamDashboard = async () => {
  const [statusCounts, assessmentCounts] = await Promise.all([
    RefundClaim.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    RefundClaim.aggregate([
      { $group: { _id: '$aiAssessment.category', count: { $sum: 1 } } },
    ]),
  ])
  const statuses = Object.fromEntries(statusCounts.map(({ _id, count }) => [_id, count]))
  const assessments = Object.fromEntries(
    assessmentCounts.map(({ _id, count }) => [_id || 'NOT_ASSESSED', count]),
  )
  return {
    statusCounts: Object.fromEntries(RefundClaim.CLAIM_STATUSES.map((status) => [status, statuses[status] || 0])),
    assessmentCounts: Object.fromEntries(
      [...RefundClaim.ASSESSMENT_CATEGORIES, 'NOT_ASSESSED']
        .map((category) => [category, assessments[category] || 0]),
    ),
  }
}

module.exports = {
  createClaim,
  addEvidence,
  getOwnedClaim,
  validateOwnedEvidenceUpload,
  prepareClaimForResponse,
  prepareCustomerClaimForResponse,
  getCustomerClaims,
  getTeamClaims,
  decideClaim,
  getTeamDashboard,
}
