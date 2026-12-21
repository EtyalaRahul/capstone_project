const mongoose = require('mongoose')
const bcrypt = require('bcryptjs')
const ROLES = require('../constants/roles')
const APPROVAL_STATUS = require('../constants/approvalStatus')

const addressSchema = new mongoose.Schema(
  {
    label: { type: String, trim: true },
    street: { type: String, trim: true },
    city: { type: String, trim: true },
    state: { type: String, trim: true },
    postalCode: { type: String, trim: true },
    landmark: { type: String, trim: true },
    latitude: { type: Number },
    longitude: { type: Number },
    isDefault: { type: Boolean, default: false },
  },
  { _id: false },
)

const deliveryDocumentSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['IDENTITY', 'VEHICLE_REGISTRATION'], required: true },
    publicId: { type: String, required: true, trim: true },
    format: { type: String, required: true, trim: true },
    accessType: { type: String, enum: ['authenticated'], default: 'authenticated' },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: false },
)

const deliveryProfileSchema = new mongoose.Schema(
  {
    vehicleType: {
      type: String,
      enum: ['BIKE', 'SCOOTER', 'BICYCLE', 'CAR'],
      default: 'BIKE',
    },
    vehicleNumber: { type: String, trim: true },
    serviceablePincodes: [{ type: String, trim: true }],
    isAvailable: { type: Boolean, default: false },
    latitude: { type: Number },
    longitude: { type: Number },
    applicationDocuments: { type: [deliveryDocumentSchema], default: [] },
    applicationRejectionReason: { type: String, trim: true, maxlength: 2000 },
    applicationSubmittedAt: { type: Date },
    applicationReviewedAt: { type: Date },
    applicationReviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    activeAssignmentCount: { type: Number, default: 0, min: 0 },
    assignmentSelectionVersion: { type: Number, default: 0, min: 0 },
  },
  { _id: false },
)

const userSchema = new mongoose.Schema(
  {
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    phone: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    password: { type: String, required: true, minlength: 8, select: false },
    passwordResetTokenHash: { type: String, select: false },
    passwordResetExpiresAt: { type: Date, select: false },
    tokenVersion: { type: Number, default: 0 },
    role: {
      type: String,
      enum: Object.values(ROLES),
      default: ROLES.CUSTOMER,
      required: true,
    },
    profileImage: { type: String, trim: true },
    addresses: [addressSchema],
    deliveryProfile: {
      type: deliveryProfileSchema,
      default: () => ({
        vehicleType: 'BIKE',
        vehicleNumber: '',
        serviceablePincodes: [],
        isAvailable: false,
      }),
    },
    isActive: { type: Boolean, default: true },
    isApproved: {
      type: String,
      enum: Object.values(APPROVAL_STATUS),
      default: APPROVAL_STATUS.PENDING,
      index: true,
    },
  },
  { timestamps: true },
)

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next()
  const salt = await bcrypt.genSalt(10)
  this.password = await bcrypt.hash(this.password, salt)
  return next()
})

userSchema.methods.comparePassword = function comparePassword(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password)
}

userSchema.methods.toSafeObject = function toSafeObject() {
  const deliveryProfile = this.deliveryProfile?.toObject
    ? this.deliveryProfile.toObject()
    : this.deliveryProfile
  if (deliveryProfile?.applicationDocuments) {
    delete deliveryProfile.applicationDocuments
  }
  if (deliveryProfile) {
    delete deliveryProfile.activeAssignmentCount
    delete deliveryProfile.assignmentSelectionVersion
  }

  return {
    _id: this._id,
    firstName: this.firstName,
    lastName: this.lastName,
    email: this.email,
    phone: this.phone,
    role: this.role,
    profileImage: this.profileImage,
    addresses: this.addresses,
    deliveryProfile,
    isActive: this.isActive,
    isApproved: this.isApproved,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  }
}

userSchema.index({ role: 1, 'deliveryProfile.isAvailable': 1 })
userSchema.index({ role: 1, 'deliveryProfile.serviceablePincodes': 1 })
userSchema.index({ role: 1, isApproved: 1, createdAt: -1 })

const User = mongoose.model('User', userSchema)

module.exports = User
