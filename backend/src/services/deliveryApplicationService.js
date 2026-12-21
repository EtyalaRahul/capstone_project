const User = require('../models/User')
const ROLES = require('../constants/roles')
const APPROVAL_STATUS = require('../constants/approvalStatus')
const Notification = require('../models/Notification')
const { uploadAuthenticatedImageToCloudinary, getAuthenticatedImageUrl } = require('./cloudinaryService')
const { recordAuditEvent } = require('./auditService')

const getDeliveryPartner = async (userId) => {
  const user = await User.findById(userId)
  if (!user || user.role !== ROLES.DELIVERY_PARTNER) {
    const error = new Error('Delivery partner not found')
    error.statusCode = 404
    throw error
  }
  return user
}

const submitApplication = async (userId, payload, files) => {
  const user = await getDeliveryPartner(userId)
  if (user.isApproved === APPROVAL_STATUS.APPROVED) {
    const error = new Error('Approved delivery partners do not need to resubmit an application')
    error.statusCode = 409
    throw error
  }
  if (
    user.isApproved === APPROVAL_STATUS.PENDING
    && user.deliveryProfile.applicationDocuments?.length
  ) {
    const error = new Error('Your delivery application is already awaiting review')
    error.statusCode = 409
    throw error
  }

  const [identity, vehicleRegistration] = await Promise.all([
    uploadAuthenticatedImageToCloudinary(files.identityDocument[0].buffer, 'delivery-applications'),
    uploadAuthenticatedImageToCloudinary(files.vehicleDocument[0].buffer, 'delivery-applications'),
  ])
  user.deliveryProfile.vehicleType = payload.vehicleType
  user.deliveryProfile.vehicleNumber = payload.vehicleNumber.trim().toUpperCase()
  user.deliveryProfile.serviceablePincodes = payload.serviceablePincodes
    .split(',')
    .map((pin) => pin.trim())
  user.deliveryProfile.applicationDocuments = [
    { type: 'IDENTITY', publicId: identity.public_id, format: identity.format },
    {
      type: 'VEHICLE_REGISTRATION',
      publicId: vehicleRegistration.public_id,
      format: vehicleRegistration.format,
    },
  ]
  user.deliveryProfile.applicationRejectionReason = undefined
  user.deliveryProfile.applicationSubmittedAt = new Date()
  user.deliveryProfile.applicationReviewedAt = undefined
  user.deliveryProfile.applicationReviewedBy = undefined
  user.deliveryProfile.isAvailable = false
  user.isApproved = APPROVAL_STATUS.PENDING
  await user.save()
  await recordAuditEvent({
    actor: user._id,
    action: 'DELIVERY_APPLICATION_SUBMITTED',
    entityType: 'DELIVERY_PARTNER',
    entityId: user._id,
    details: { status: APPROVAL_STATUS.PENDING },
  })
  await Notification.create({
    recipientRole: ROLES.FOODIE_HUB_TEAM,
    type: 'DELIVERY_APPLICATION_UPDATE',
    message: 'A new delivery partner application is ready for review.',
    resourceId: user._id,
  })

  return user.toSafeObject()
}

const getAdminApplication = (user) => {
  const result = user.toSafeObject()
  result.deliveryProfile.applicationDocuments = (user.deliveryProfile.applicationDocuments || [])
    .map((document) => ({
      type: document.type,
      uploadedAt: document.uploadedAt,
      url: getAuthenticatedImageUrl(document),
    }))
  result.deliveryProfile.applicationRejectionReason = user.deliveryProfile.applicationRejectionReason
  result.deliveryProfile.applicationSubmittedAt = user.deliveryProfile.applicationSubmittedAt
  result.deliveryProfile.applicationReviewedAt = user.deliveryProfile.applicationReviewedAt
  return result
}

const reviewApplication = async (userId, reviewer, approvalStatus, reason = '') => {
  const user = await getDeliveryPartner(userId)
  if (user.isApproved !== APPROVAL_STATUS.PENDING) {
    const error = new Error('Only pending delivery partners can be reviewed')
    error.statusCode = 409
    throw error
  }

  user.isApproved = approvalStatus
  user.deliveryProfile.isAvailable = false
  user.deliveryProfile.applicationRejectionReason = approvalStatus === APPROVAL_STATUS.REJECTED
    ? reason.trim()
    : undefined
  user.deliveryProfile.applicationReviewedAt = new Date()
  user.deliveryProfile.applicationReviewedBy = reviewer._id
  await user.save()
  await recordAuditEvent({
    actor: reviewer._id,
    action: approvalStatus === APPROVAL_STATUS.APPROVED
      ? 'DELIVERY_APPLICATION_APPROVED'
      : 'DELIVERY_APPLICATION_REJECTED',
    entityType: 'DELIVERY_PARTNER',
    entityId: user._id,
    details: { status: approvalStatus, reason: reason.trim() },
  })

  await Notification.create({
    recipient: user._id,
    type: 'DELIVERY_APPLICATION_UPDATE',
    message: approvalStatus === APPROVAL_STATUS.APPROVED
      ? 'Your delivery partner application was approved. You can now set your availability.'
      : `Your delivery partner application was rejected: ${reason.trim()}`,
    resourceId: user._id,
  })

  return user.toSafeObject()
}

module.exports = { submitApplication, getAdminApplication, reviewApplication }
