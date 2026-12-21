const asyncHandler = require('../utils/asyncHandler')
const { successResponse } = require('../utils/response')
const Notification = require('../models/Notification')

const getNotifications = asyncHandler(async (req, res) => {
  const filter = {
    $or: [
      { recipient: req.user._id },
      { recipientRole: req.user.role, isResolved: false },
    ],
  }
  const notifications = await Notification.find(filter).sort({ createdAt: -1 }).limit(50)
  return successResponse(res, 'Notifications fetched successfully', notifications)
})

const markNotificationRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    {
      _id: req.params.notificationId,
      $or: [
        { recipient: req.user._id },
        { recipientRole: req.user.role, isResolved: false },
      ],
    },
    { $set: { isRead: true } },
    { new: true },
  )

  if (!notification) {
    const error = new Error('Notification not found')
    error.statusCode = 404
    throw error
  }
  return successResponse(res, 'Notification marked as read', notification)
})

module.exports = { getNotifications, markNotificationRead }
