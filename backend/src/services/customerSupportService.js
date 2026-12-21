const Order = require('../models/Order')
const SupportIssue = require('../models/SupportIssue')
const cloudinaryService = require('./cloudinaryService')
const { customerSupportChat } = require('./aiService')

const toSupportOrder = (order) => ({
  order_ref: order._id.toString().slice(-8).toUpperCase(),
  status: order.status,
  restaurant: order.restaurant?.name || 'Restaurant',
  placed_at: order.createdAt?.toISOString() || null,
  total: order.pricing?.grandTotal ?? null,
  payment_method: order.payment?.method || null,
  payment_status: order.payment?.status || null,
  items: (order.items || []).slice(0, 20).map((item) => ({
    name: item.name,
    quantity: item.quantity,
    unit_price: item.price,
  })),
  status_history: (order.statusHistory || []).slice(-10).map((entry) => ({
    status: entry.status,
    changed_at: entry.changedAt?.toISOString() || null,
  })),
})

const getCustomerSupportReply = async (customerId, { message, conversation = [] }) => {
  const orders = await Order.find({ customer: customerId })
    .sort({ createdAt: -1 })
    .limit(20)
    .populate('restaurant', 'name')
    .select(
      '_id status createdAt restaurant items.name items.quantity items.price '
      + 'pricing.grandTotal payment.method payment.status statusHistory.status statusHistory.changedAt',
    )
    .lean()

  return customerSupportChat({
    question: message.trim(),
    orderContext: orders.map(toSupportOrder),
    conversation: conversation.slice(-12),
  })
}

const createSupportIssue = async (customerId, file, caption = '') => {
  const uploaded = await cloudinaryService.uploadAuthenticatedImageToCloudinary(
    file.buffer,
    'support-issues',
  )
  const issue = await SupportIssue.create({
    customer: customerId,
    caption,
    image: {
      publicId: uploaded.public_id,
      format: uploaded.format,
      accessType: 'authenticated',
    },
  })

  return {
    _id: issue._id,
    caption: issue.caption,
    createdAt: issue.createdAt,
    image: {
      url: cloudinaryService.getAuthenticatedImageUrl(issue.image),
    },
  }
}

module.exports = {
  getCustomerSupportReply,
  createSupportIssue,
}
