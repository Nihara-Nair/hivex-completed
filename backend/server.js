require('dotenv').config()

const connectDB = require('./config/db')

const missing = ['MONGO_URI', 'JWT_SECRET'].filter((k) => !process.env[k])
if (missing.length) {
  console.error(`Missing required environment variables: ${missing.join(', ')}`)
  process.exit(1)
}

if (process.env.NODE_ENV === 'production' && process.env.JWT_SECRET.length < 32) {
  console.error('JWT_SECRET must be at least 32 characters in production.')
  process.exit(1)
}

const app = require('./app')
const PORT = process.env.PORT || 5000

const start = async () => {
  await connectDB()
  const server = app.listen(PORT, () => {
    console.log(`HiveX backend running on port ${PORT}`)
  })

  const shutdown = (signal) => {
    console.log(`${signal} received, shutting down...`)
    server.close(() => require('mongoose').connection.close().then(() => process.exit(0)))
  }
  process.on('SIGINT', () => shutdown('SIGINT'))
  process.on('SIGTERM', () => shutdown('SIGTERM'))
}

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled rejection:', reason)
})

start()
