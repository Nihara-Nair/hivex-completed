const express = require('express')
const protect = require('../middleware/authMiddleware')

const {
  registerUser,
  loginUser,
  forgotPassword,
  resetPassword
} = require('../controllers/authController')

const applyIdValidation = require('../middleware/validateObjectId')

const router = express.Router()
applyIdValidation(router)

// Register
router.post('/register', registerUser)

// Login
router.post('/login', loginUser)

// Protected test route
router.get('/me', protect, (req, res) => {
  res.json({
    message: 'Protected route accessed successfully',
    user: req.user
  })
})

// Password reset (request a link, then submit the new password)
router.post('/forgot-password', forgotPassword)
router.post('/reset-password', resetPassword)

module.exports = router