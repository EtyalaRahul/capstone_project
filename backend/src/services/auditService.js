const mongoose = require('mongoose')
const AuditLog = require('../models/AuditLog')

const recordAuditEvent = ({ actor, action, entityType, entityId, details = {} }) => (
  AuditLog.create({ actor, action, entityType, entityId, details })
)

const getAuditLogs = async (query) => {
  const page = Math.max(Number(query.page) || 1, 1)
  const limit = Math.min(Math.max(Number(query.limit) || 25, 1), 100)
  const filter = {}
  if (query.action) filter.action = query.action
  if (query.entityType) filter.entityType = query.entityType
  if (query.actor && mongoose.Types.ObjectId.isValid(query.actor)) filter.actor = query.actor
  if (query.entityId && mongoose.Types.ObjectId.isValid(query.entityId)) filter.entityId = query.entityId

  const [data, total] = await Promise.all([
    AuditLog.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('actor', 'firstName lastName email role'),
    AuditLog.countDocuments(filter),
  ])
  return {
    data,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  }
}

module.exports = { recordAuditEvent, getAuditLogs }
