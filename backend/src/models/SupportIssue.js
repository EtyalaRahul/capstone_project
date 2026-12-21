const mongoose = require('mongoose')

const supportIssueSchema = new mongoose.Schema(
  {
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    caption: { type: String, trim: true, maxlength: 1000, default: '' },
    image: {
      publicId: { type: String, required: true, trim: true },
      format: { type: String, required: true, trim: true },
      accessType: { type: String, enum: ['authenticated'], default: 'authenticated' },
    },
  },
  { timestamps: true },
)

supportIssueSchema.index({ customer: 1, createdAt: -1 })

module.exports = mongoose.model('SupportIssue', supportIssueSchema)
