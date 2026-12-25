const { errorResponse } = require('../utils/response')

const createRateLimiter = ({ windowMs, max, message }) => {
  const requestsByIp = new Map()

  return (req, res, next) => {
    const now = Date.now()
    const key = req.ip
    let entry = requestsByIp.get(key)

    // rate limiting code

    if (!entry || entry.resetAt <= now) {
      if (requestsByIp.size >= 10000) {
        for (const [ip, value] of requestsByIp) {
          if (value.resetAt <= now) requestsByIp.delete(ip)
        }
      }
      if (!requestsByIp.has(key) && requestsByIp.size >= 10000) {
        res.set('Retry-After', String(Math.ceil(windowMs / 1000)))
        return errorResponse(res, 'Rate limit capacity reached. Try again later.', [], 429)
      }
      entry = { count: 0, resetAt: now + windowMs }
      requestsByIp.set(key, entry)
    }

    entry.count += 1
    if (entry.count > max) {
      res.set('Retry-After', String(Math.ceil((entry.resetAt - now) / 1000)))
      return errorResponse(res, message, [], 429)
    }
    return next()
  }
}

const apiRateLimit = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 300,
  message: 'Too many requests. Please try again later.',
})

const authRateLimit = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: 'Too many authentication attempts. Please try again later.',
})

const aiRateLimit = createRateLimiter({
  windowMs: 60 * 60 * 1000,
  max: 30,
  message: 'Too many AI-assisted requests. Please try again later.',
})

module.exports = { apiRateLimit, authRateLimit, aiRateLimit }
