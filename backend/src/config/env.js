const dotenv = require('dotenv')

dotenv.config()

const requiredEnvVars = [
  'MONGO_URI',
  'PORT',
  'JWT_SECRET_KEY',
  'CLOUDINARY_CLOUD_NAME',
  'CLOUDINARY_API_KEY',
  'CLOUDINARY_API_SECRET',
]

const missing = requiredEnvVars.filter((key) => !process.env[key])

if (missing.length > 0) {
  throw new Error(`Missing required environment variables: ${missing.join(', ')}`)
}

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 3000,
  mongoUri: process.env.MONGO_URI,
  jwtSecret: process.env.JWT_SECRET_KEY,
  cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME,
  cloudinaryApiKey: process.env.CLOUDINARY_API_KEY,
  cloudinaryApiSecret: process.env.CLOUDINARY_API_SECRET,
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  aiServiceBaseUrl: process.env.AI_SERVICE_BASE_URL || 'http://127.0.0.1:8000',
  aiServiceTimeoutMs: process.env.AI_SERVICE_TIMEOUT_MS === undefined
    ? 70000
    : Number(process.env.AI_SERVICE_TIMEOUT_MS),
  resendApiKey: process.env.RESEND_API_KEY || '',
  passwordResetEmailFrom: process.env.PASSWORD_RESET_EMAIL_FROM || '',
}

if (!Number.isInteger(env.aiServiceTimeoutMs) || env.aiServiceTimeoutMs < 1000 || env.aiServiceTimeoutMs > 120000) {
  throw new Error('AI_SERVICE_TIMEOUT_MS must be an integer between 1000 and 120000')
}

if (env.nodeEnv === 'production' && !process.env.FRONTEND_URL) {
  throw new Error('FRONTEND_URL is required in production')
}

module.exports = env
