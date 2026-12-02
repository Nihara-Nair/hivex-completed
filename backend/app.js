const express = require('express')
const cors = require('cors')

const securityHeaders = require('./middleware/securityHeaders')
const createRateLimiter = require('./middleware/rateLimiter')
const { notFound, errorHandler } = require('./middleware/errorHandler')

const app = express()

app.disable('x-powered-by')
app.set('trust proxy', 1)

// CORS: set CLIENT_URL (comma separated) in production; open in development.
const allowedOrigins = (process.env.CLIENT_URL || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean)

app.use(
  cors({
    origin: allowedOrigins.length ? allowedOrigins : true,
    credentials: true
  })
)
app.use(securityHeaders)
// Profile / post / lost-found images may be sent as base64 data URLs.
app.use(express.json({ limit: process.env.JSON_LIMIT || '10mb' }))

// Rate limits
app.use('/api', createRateLimiter({ windowMs: 15 * 60 * 1000, max: 1000 }))
app.use(
  '/api/auth',
  createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 30,
    message: 'Too many authentication attempts, please try again in a few minutes.'
  })
)

app.use('/api/auth', require('./routes/authRoutes'))
app.use('/api/clubs', require('./routes/clubRoutes'))
app.use('/api/posts', require('./routes/postRoutes'))
app.use('/api/comments', require('./routes/commentRoutes'))
app.use('/api/events', require('./routes/eventRoutes'))
app.use('/api/registrations', require('./routes/registrationRoutes'))
app.use('/api/lost-found', require('./routes/lostFoundRoutes'))
app.use('/api/lost-found-messages', require('./routes/lostFoundMessageRoutes'))
app.use('/api/queries', require('./routes/queryRoutes'))
app.use('/api/notifications', require('./routes/notificationRoutes'))
app.use('/api/rsvps', require('./routes/rsvpRoutes'))
app.use('/api/saved-items', require('./routes/savedItemRoutes'))
app.use('/api/wellness', require('./routes/wellnessRoutes'))
app.use('/api/users', require('./routes/userRoutes'))
app.use('/api/admin', require('./routes/adminRoutes'))

app.get('/', (req, res) => {
  res.json({ message: 'HiveX Backend is running 🚀' })
})

app.get('/api/health', (req, res) => {
  const mongoose = require('mongoose')
  res.json({
    status: 'ok',
    db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    uptime: Math.round(process.uptime())
  })
})

app.use(notFound)
app.use(errorHandler)

module.exports = app
