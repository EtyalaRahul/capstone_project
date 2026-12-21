const mongoose = require('mongoose')
const ORDER_STATUS = require('../constants/orderStatus')
const PAYMENT_STATUS = require('../constants/paymentStatus')

const DELIVERY_ASSIGNMENT_STATUS = [
  'PENDING',
  'ASSIGNED',
  'ACCEPTED',
  'REJECTED',
  'PICKED_UP',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
]

const orderItemSchema = new mongoose.Schema(
  {
    foodItem: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FoodItem',
      required: true,
    },
    name: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
    subtotal: { type: Number, required: true, min: 0 },
  },
  { _id: false },
)

const statusHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: Object.values(ORDER_STATUS),
      required: true,
    },
    changedAt: { type: Date, default: Date.now },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { _id: false },
)

const deliveryAssignmentHistorySchema = new mongoose.Schema(
  {
    partner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: { type: String, enum: DELIVERY_ASSIGNMENT_STATUS, required: true },
    changedAt: { type: Date, default: Date.now },
    reason: { type: String, trim: true, maxlength: 500 },
  },
  { _id: false },
)

const orderSchema = new mongoose.Schema(
  {
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
      index: true,
    },
    deliveryPartner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    deliveryAssignmentStatus: {
      type: String,
      enum: DELIVERY_ASSIGNMENT_STATUS,
      default: 'PENDING',
      index: true,
    },
    deliveryAssignmentHistory: {
      type: [deliveryAssignmentHistorySchema],
      default: [],
    },
    rejectedDeliveryPartners: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    }],
    items: {
      type: [orderItemSchema],
      validate: {
        validator: (items) => Array.isArray(items) && items.length > 0,
        message: 'Order must contain at least one item',
      },
    },
    pricing: {
      itemTotal: { type: Number, required: true, min: 0 },
      deliveryFee: { type: Number, required: true, min: 0 },
      tax: { type: Number, required: true, min: 0 },
      discount: { type: Number, required: true, min: 0 },
      grandTotal: { type: Number, required: true, min: 0 },
    },
    deliveryAddress: {
      label: { type: String, required: true },
      street: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, required: true },
      postalCode: { type: String, required: true, trim: true },
      landmark: { type: String },
      latitude: { type: Number },
      longitude: { type: Number },
    },
    payment: {
      method: { type: String, enum: ['COD', 'UPI', 'ONLINE'], required: true },
      status: {
        type: String,
        enum: Object.values(PAYMENT_STATUS),
        default: PAYMENT_STATUS.PENDING,
      },
      transactionId: { type: String, default: null },
    },
    status: {
      type: String,
      enum: Object.values(ORDER_STATUS),
      default: ORDER_STATUS.PLACED,
      index: true,
    },
    statusHistory: {
      type: [statusHistorySchema],
      default: [],
    },
  },
  { timestamps: true },
)

orderSchema.index({ createdAt: -1 })
orderSchema.index({ status: 1, deliveryAssignmentStatus: 1, 'deliveryAddress.postalCode': 1 })

const Order = mongoose.model('Order', orderSchema)

module.exports = Order
