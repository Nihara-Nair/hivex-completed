const notFound = (req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` })
}

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err)

  if (err.type === 'entity.too.large') {
    return res.status(413).json({ message: 'Request body too large' })
  }
  if (err.type === 'entity.parse.failed' || err instanceof SyntaxError) {
    return res.status(400).json({ message: 'Invalid JSON in request body' })
  }

  const status = err.status || err.statusCode || 500
  if (status >= 500) console.error(err)
  res.status(status).json({
    message: status >= 500 ? 'Internal server error' : err.message
  })
}

module.exports = { notFound, errorHandler }
