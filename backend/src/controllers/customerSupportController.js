const asyncHandler = require('../utils/asyncHandler')
const { successResponse } = require('../utils/response')
const customerSupportService = require('../services/customerSupportService')

const chat = asyncHandler(async (req, res) => {
  const response = await customerSupportService.getCustomerSupportReply(
    req.user._id,
    req.body,
  )
  return successResponse(res, 'Customer support response generated', response)
})

const uploadIssueImage = asyncHandler(async (req, res) => {
  const issue = await customerSupportService.createSupportIssue(
    req.user._id,
    req.file,
    req.body?.caption?.trim() || '',
  )
  return successResponse(res, 'Image saved to your support issue', issue, 201)
})

module.exports = {
  chat,
  uploadIssueImage,
}
