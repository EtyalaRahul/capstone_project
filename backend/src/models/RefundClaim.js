const mongoose = require('mongoose')

const REASONS = [
  'DAMAGED_FOOD',
  'SPOILED_FOOD',
  'WRONG_FOOD',
  'MISSING_FOOD',
  'INCORRECT_QUANTITY',
  'DAMAGED_PACKAGING',
  'OTHER',
]
const CLAIM_STATUSES = [
  'PENDING_AI',
  'READY_FOR_HUMAN_REVIEW',
  'NEEDS_MORE_EVIDENCE',
  'FLAGGED',
  'APPROVED',
  'REJECTED',
]
const ASSESSMENT_CATEGORIES = [
  'LIKELY_GENUINE',
  'SUSPICIOUS',
  'INCONCLUSIVE',
  'INSUFFICIENT_EVIDENCE',
]

const evidenceSchema = new mongoose.Schema(
  {
    url: { type: String, trim: true },
    publicId: { type: String, trim: true },
    format: { type: String, trim: true },
    accessType: { type: String, enum: ['upload', 'authenticated'], default: 'upload' },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: false },
)

const decisionSchema = new mongoose.Schema(
  {
    action: { type: String, enum: ['APPROVED', 'REJECTED', 'REQUEST_EVIDENCE', 'FLAGGED'], required: true },
    reviewer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    remarks: { type: String, required: true, trim: true, maxlength: 2000 },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false },
)

const refundClaimSchema = new mongoose.Schema(
  {
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    restaurant: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true },
    foodItem: { type: mongoose.Schema.Types.ObjectId, ref: 'FoodItem', required: true },
    reason: { type: String, enum: REASONS, required: true },
    complaint: { type: String, required: true, trim: true, maxlength: 5000 },
    status: { type: String, enum: CLAIM_STATUSES, default: 'PENDING_AI', index: true },
    evidence: { type: [evidenceSchema], default: [] },
    aiAssessment: {
      category: { type: String, enum: ASSESSMENT_CATEGORIES },
      reasoning: { type: String, trim: true, maxlength: 5000 },
      observations: { type: [String], default: [] },
      confidence: { type: Number, min: 0, max: 1 },
      aiGeneratedScore: { type: Number, min: 0, max: 100 },
      aiGeneratedVerdict: {
        type: String,
        enum: ['LIKELY_AI_GENERATED', 'LIKELY_NOT_AI_GENERATED', 'INCONCLUSIVE'],
      },
      relevance: { type: String, trim: true, maxlength: 2000 },
      verificationStatus: { type: String, enum: ['NOT_STARTED', 'COMPLETED', 'FAILED'], default: 'NOT_STARTED' },
      model: { type: String, trim: true },
      analyzedAt: { type: Date },
    },
    decisions: { type: [decisionSchema], default: [] },
  },
  { timestamps: true },
)

refundClaimSchema.index({ customer: 1, createdAt: -1 })
refundClaimSchema.index({ status: 1, createdAt: -1 })
refundClaimSchema.index({ order: 1, customer: 1, foodItem: 1 }, { unique: true })

const RefundClaim = mongoose.model('RefundClaim', refundClaimSchema)
RefundClaim.REASONS = REASONS
RefundClaim.CLAIM_STATUSES = CLAIM_STATUSES
RefundClaim.ASSESSMENT_CATEGORIES = ASSESSMENT_CATEGORIES

module.exports = RefundClaim
