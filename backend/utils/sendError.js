// Central place to turn thrown errors into sensible HTTP responses.
const isProd = process.env.NODE_ENV === 'production'

const sendError = (res, error, fallbackMessage = 'Something went wrong') => {
  if (res.headersSent) return

  if (error?.name === 'ValidationError') {
    const details = Object.values(error.errors || {}).map((e) => e.message)
    return res.status(400).json({
      message: details[0] || 'Validation failed',
      errors: details
    })
  }

  if (error?.name === 'CastError') {
    return res.status(400).json({ message: `Invalid ${error.path || 'id'}` })
  }

  if (error?.code === 11000) {
    const field = Object.keys(error.keyPattern || {})[0] || 'value'
    return res.status(409).json({ message: `${field} already exists` })
  }

  if (!isProd) console.error(fallbackMessage, '-', error?.message)

  return res.status(500).json({
    message: fallbackMessage,
    error: isProd ? undefined : error?.message
  })
}

module.exports = sendError
