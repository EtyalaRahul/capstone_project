const asyncHandler = require('../utils/asyncHandler')
const { successResponse } = require('../utils/response')
const refundService = require('../services/refundService')
const { uploadRefundEvidenceToCloudinary } = require('../services/cloudinaryService')

const createClaim = asyncHandler(async (req, res) => {
  const claim = await refundService.createClaim(req.user._id, req.body)
  return successResponse(res, 'Refund claim created', claim, 201)
})

const getMyClaims = asyncHandler(async (req, res) => {
  const claims = await refundService.getCustomerClaims(req.user._id)
  return successResponse(res, 'Refund claims fetched successfully', claims)
})

const getMyClaim = asyncHandler(async (req, res) => {
  const claim = await refundService.getOwnedClaim(req.params.claimId, req.user._id)
  return successResponse(
    res,
    'Refund claim fetched successfully',
    refundService.prepareCustomerClaimForResponse(claim),
  )
})

const uploadEvidence = asyncHandler(async (req, res) => {
  await refundService.validateOwnedEvidenceUpload(req.params.claimId, req.user._id, req.files.length)
  const uploads = await Promise.all(
    req.files.map((file) => uploadRefundEvidenceToCloudinary(file.buffer)),
  )
  const claim = await refundService.addEvidence(req.params.claimId, req.user._id, uploads)
  const aiUnavailable = claim.aiStatus === 'UNAVAILABLE'
  return successResponse(
    res,
    aiUnavailable
      ? 'Evidence was saved; the claim is queued for human review while AI analysis is unavailable.'
      : 'Evidence uploaded and assessed',
    claim,
    aiUnavailable ? 202 : 200,
  )
})

const getTeamDashboard = asyncHandler(async (req, res) => {
  const dashboard = await refundService.getTeamDashboard()
  return successResponse(res, 'Foodie Hub operations dashboard fetched successfully', dashboard)
})

const getTeamClaims = asyncHandler(async (req, res) => {
  const result = await refundService.getTeamClaims(req.query)
  return successResponse(res, 'Refund claims fetched successfully', result.data, 200, result.pagination)
})

const decideClaim = asyncHandler(async (req, res) => {
  const claim = await refundService.decideClaim(
    req.params.claimId,
    req.user,
    req.body.action,
    req.body.remarks.trim(),
  )
  return successResponse(res, 'Refund decision saved', claim)
})

module.exports = {
  createClaim,
  getMyClaims,
  getMyClaim,
  uploadEvidence,
  getTeamDashboard,
  getTeamClaims,
  decideClaim,
}
