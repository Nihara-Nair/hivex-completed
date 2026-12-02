const jwt = require('jsonwebtoken')
const User = require('../models/User')

const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        message: 'Not authorized. No token provided.'
      })
    }

    const token = authHeader.split(' ')[1]

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    )

    const user = await User.findById(decoded.userId).select('-password')

    if (!user) {
      return res.status(401).json({
        message: 'User not found.'
      })
    }

    req.user = user

    next()
  } catch (error) {
    return res.status(401).json({
      message: 'Not authorized. Invalid token.'
    })
  }
}

// Attaches req.user when a valid token is present, but never blocks the request.
protect.optional = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const decoded = jwt.verify(authHeader.split(' ')[1], process.env.JWT_SECRET)
      const user = await User.findById(decoded.userId).select('-password')
      if (user) req.user = user
    }
  } catch {
    // ignore invalid tokens on public routes
  }
  next()
}

module.exports = protect