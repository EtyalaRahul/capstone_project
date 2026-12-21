const test = require('node:test')
const assert = require('node:assert/strict')
const User = require('../src/models/User')
const Notification = require('../src/models/Notification')
const AuditLog = require('../src/models/AuditLog')
const APPROVAL_STATUS = require('../src/constants/approvalStatus')
const ROLES = require('../src/constants/roles')
const { reviewApplication } = require('../src/services/deliveryApplicationService')

const reviewWithoutDocuments = async (approvalStatus, reason = '') => {
  const reviewerId = '64b000000000000000000002'
  const user = {
    _id: '64b000000000000000000001',
    role: ROLES.DELIVERY_PARTNER,
    isApproved: APPROVAL_STATUS.PENDING,
    deliveryProfile: { applicationDocuments: [], isAvailable: true },
    save: async () => {},
    toSafeObject() {
      return {
        _id: this._id,
        isApproved: this.isApproved,
        deliveryProfile: this.deliveryProfile,
      }
    },
  }
  const originalFindById = User.findById
  const originalNotificationCreate = Notification.create
  const originalAuditCreate = AuditLog.create

  User.findById = async () => user
  Notification.create = async () => {}
  AuditLog.create = async () => {}

  try {
    const result = await reviewApplication(
      user._id,
      { _id: reviewerId },
      approvalStatus,
      reason,
    )
    return { result, user }
  } finally {
    User.findById = originalFindById
    Notification.create = originalNotificationCreate
    AuditLog.create = originalAuditCreate
  }
}

test('admin can approve a pending delivery partner without submitted documents', async () => {
  const { result, user } = await reviewWithoutDocuments(APPROVAL_STATUS.APPROVED)

  assert.equal(result.isApproved, APPROVAL_STATUS.APPROVED)
  assert.equal(user.deliveryProfile.isAvailable, false)
  assert.ok(user.deliveryProfile.applicationReviewedAt instanceof Date)
})

test('admin can reject a pending delivery partner without submitted documents', async () => {
  const { result } = await reviewWithoutDocuments(APPROVAL_STATUS.REJECTED, 'Application incomplete')

  assert.equal(result.isApproved, APPROVAL_STATUS.REJECTED)
  assert.equal(result.deliveryProfile.applicationRejectionReason, 'Application incomplete')
})
