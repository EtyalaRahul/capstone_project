const mongoose = require('mongoose')
const ROLES = require('../constants/roles')

const notificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    recipientRole: {
      type: String,
      enum: Object.values(ROLES),
      default: null,
      index: true,
    },
    type: {
      type: String,
      enum: [
        'DELIVERY_ASSIGNMENT',
        'DELIVERY_ASSIGNMENT_PENDING',
        'REFUND_UPDATE',
        'DELIVERY_APPLICATION_UPDATE',
        'ORDER_UPDATE',
        'RESTAURANT_APPLICATION_UPDATE',
        'REFUND_CLAIM_SUBMITTED',
      ],
      required: true,
    },
    message: { type: String, required: true, trim: true, maxlength: 500 },
    resourceId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
    isRead: { type: Boolean, default: false, index: true },
    isResolved: { type: Boolean, default: false, index: true },
  },
  { timestamps: true },
)

notificationSchema.index({ recipient: 1, createdAt: -1 })
notificationSchema.index({ recipientRole: 1, isResolved: 1, createdAt: -1 })

module.exports = mongoose.model('Notification', notificationSchema)
