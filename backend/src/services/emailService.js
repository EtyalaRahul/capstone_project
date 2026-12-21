const env = require('../config/env')

const assertPasswordResetEmailConfigured = () => {
  if (!env.resendApiKey || !env.passwordResetEmailFrom) {
    const error = new Error(
      'Password reset email is not configured. Set RESEND_API_KEY and PASSWORD_RESET_EMAIL_FROM.',
    )
    error.statusCode = 503
    throw error
  }
}

const sendPasswordResetEmail = async (email, resetUrl) => {
  assertPasswordResetEmailConfigured()

  let response
  try {
    response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: env.passwordResetEmailFrom,
        to: [email],
        subject: 'Reset your Foodie Hub password',
        text: [
          'We received a request to reset your Foodie Hub password.',
          `Use this link within 15 minutes: ${resetUrl}`,
          'If you did not request this, you can ignore this message.',
        ].join('\n\n'),
      }),
      signal: AbortSignal.timeout(15000),
    })
  } catch {
    const error = new Error('Password reset email could not be delivered')
    error.statusCode = 502
    throw error
  }

  if (!response.ok) {
    const error = new Error(`Password reset email provider returned status ${response.status}`)
    error.statusCode = 502
    throw error
  }
}

module.exports = { assertPasswordResetEmailConfigured, sendPasswordResetEmail }
