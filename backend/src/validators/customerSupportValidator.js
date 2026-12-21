const validateCustomerSupportChat = (req) => {
  const errors = []
  const { message, conversation = [] } = req.body || {}

  if (typeof message !== 'string' || !message.trim() || message.trim().length > 1000) {
    errors.push('message must be a non-empty string of at most 1000 characters')
  }
  if (
    !Array.isArray(conversation)
    || conversation.length > 12
    || conversation.some((entry) => (
      !entry
      || !['customer', 'assistant'].includes(entry.role)
      || typeof entry.content !== 'string'
      || !entry.content.trim()
      || entry.content.length > 5000
    ))
  ) {
    errors.push('conversation must contain at most 12 valid customer and assistant messages')
  }

  return { isValid: errors.length === 0, errors }
}

const validateCustomerSupportIssueImage = (req) => {
  const errors = []
  const caption = req.body?.caption ?? ''

  if (!req.file) errors.push('an image is required')
  if (typeof caption !== 'string' || caption.length > 1000) {
    errors.push('caption must be a string of at most 1000 characters')
  }

  return { isValid: errors.length === 0, errors }
}

module.exports = {
  validateCustomerSupportChat,
  validateCustomerSupportIssueImage,
}
