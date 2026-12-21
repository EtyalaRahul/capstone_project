const mongoose = require('mongoose')
const RefundClaim = require('../models/RefundClaim')

const createClaimValidator = (req) => {
  const errors = []
  const { orderId, foodItemId, reason, complaint } = req.body
  if (!mongoose.Types.ObjectId.isValid(orderId)) errors.push('valid orderId is required')
  if (!mongoose.Types.ObjectId.isValid(foodItemId)) errors.push('valid foodItemId is required')
  if (!RefundClaim.REASONS.includes(reason)) errors.push('valid refund reason is required')
  if (typeof complaint !== 'string' || !complaint.trim() || complaint.length > 5000) {
    errors.push('complaint must be a non-empty string of at most 5000 characters')
  }
  return { isValid: errors.length === 0, errors }
}

const claimIdValidator = (req) => {
  const errors = []
  if (!mongoose.Types.ObjectId.isValid(req.params.claimId)) errors.push('invalid claimId')
  return { isValid: errors.length === 0, errors }
}

const evidenceValidator = (req) => {
  const errors = []
  if (!Array.isArray(req.files) || req.files.length < 1 || req.files.length > 3) {
    errors.push('upload between 1 and 3 evidence images')
  }
  return { isValid: errors.length === 0, errors }
}

const decisionValidator = (req) => {
  const errors = []
  const actions = ['APPROVED', 'REJECTED', 'REQUEST_EVIDENCE', 'FLAGGED']
  if (!actions.includes(req.body.action)) errors.push('invalid decision action')
  if (typeof req.body.remarks !== 'string' || !req.body.remarks.trim() || req.body.remarks.length > 2000) {
    errors.push('remarks must be a non-empty string of at most 2000 characters')
  }
  return { isValid: errors.length === 0, errors }
}

const createTeamMemberValidator = (req) => {
  const errors = []
  const { firstName, lastName, email, phone, password } = req.body
  if (typeof firstName !== 'string' || !firstName.trim()) errors.push('firstName is required')
  if (typeof lastName !== 'string' || !lastName.trim()) errors.push('lastName is required')
  if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push('valid email is required')
  if (typeof phone !== 'string' || !/^[0-9]{10,15}$/.test(phone)) errors.push('valid phone is required')
  if (typeof password !== 'string' || password.length < 8) errors.push('password must be at least 8 characters')
  return { isValid: errors.length === 0, errors }
}

module.exports = {
  createClaimValidator,
  claimIdValidator,
  evidenceValidator,
  decisionValidator,
  createTeamMemberValidator,
}
