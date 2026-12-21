const express = require('express')
const cors = require('cors')
const helmet = require('helmet')
const morgan = require('morgan')
const env = require('./config/env')
const authRoutes = require('./routes/authRoutes')
const restaurantRoutes = require('./routes/restaurantRoutes')
const menuRoutes = require('./routes/menuRoutes')
const orderRoutes = require('./routes/orderRoutes')
const deliveryRoutes = require('./routes/deliveryRoutes')
const adminRoutes = require('./routes/adminRoutes')
const notificationRoutes = require('./routes/notificationRoutes')
const { customerRefundRoutes, teamRefundRoutes } = require('./routes/refundRoutes')
const customerSupportRoutes = require('./routes/customerSupportRoutes')
const { notFoundHandler, errorHandler } = require('./middleware/errorMiddleware')
const { apiRateLimit } = require('./middleware/rateLimitMiddleware')

const app = express()

const allowedOrigins = [env.frontendUrl, 'http://127.0.0.1:5173']

app.use(helmet())
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true)
      }
      return callback(new Error('CORS origin not allowed'))
    },
    credentials: true,
  }),
)
app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'))
app.use(express.json({ limit: '1mb' }))
app.use('/api', apiRateLimit)

app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'API is running',
  })
})

app.use('/api/auth', authRoutes)
app.use('/api/restaurants', restaurantRoutes)
app.use('/api', menuRoutes)
app.use('/api', orderRoutes)
app.use('/api', deliveryRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/notifications', notificationRoutes)
app.use('/api/refunds', customerRefundRoutes)
app.use('/api/team', teamRefundRoutes)
app.use('/api/support', customerSupportRoutes)

app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Welcome to the Food Delivery API',
  })
})

app.use(notFoundHandler)
app.use(errorHandler)

module.exports = app
