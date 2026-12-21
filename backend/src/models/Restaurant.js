const mongoose = require('mongoose')
const APPROVAL_STATUS = require('../constants/approvalStatus')

const approvalHistorySchema = new mongoose.Schema(
  {
    status: { type: String, enum: Object.values(APPROVAL_STATUS), required: true },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reason: { type: String, trim: true, maxlength: 2000 },
    changedAt: { type: Date, default: Date.now },
  },
  { _id: false },
)

const restaurantSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    image: { type: String, trim: true },
    cuisineTypes: [{ type: String, trim: true, index: true }],
    address: {
      street: { type: String, required: true, trim: true },
      city: { type: String, required: true, trim: true },
      state: { type: String, required: true, trim: true },
      postalCode: { type: String, required: true, trim: true },
      landmark: { type: String, trim: true },
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number],
        default: [0, 0],
      },
    },
    phone: { type: String, required: true, trim: true },
    openingTime: { type: String, trim: true },
    closingTime: { type: String, trim: true },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    deliveryTime: { type: Number, default: 30, min: 1 },
    minimumOrder: { type: Number, default: 0, min: 0 },
    isOpen: { type: Boolean, default: true },
    approvalStatus: {
      type: String,
      enum: Object.values(APPROVAL_STATUS),
      default: APPROVAL_STATUS.PENDING,
      index: true,
    },
    rejectionReason: { type: String, trim: true, maxlength: 2000 },
    approvalHistory: { type: [approvalHistorySchema], default: [] },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
)

restaurantSchema.index({ location: '2dsphere' })

const Restaurant = mongoose.model('Restaurant', restaurantSchema)

module.exports = Restaurant
