const sendError = require('../utils/sendError')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const crypto = require('crypto')
const User = require('../models/User')
const sendMail = require('../utils/mailer')

// Register User
const registerUser = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      rollNumber,
      course,
      year,
      division,
      graduationYear
    } = req.body

    // Basic validation
    if (
      !name ||
      !email ||
      !password ||
      !rollNumber ||
      !course ||
      !year ||
      !division
    ) {
      return res.status(400).json({
        message: 'All required fields must be provided'
      })
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

    if (!emailRegex.test(email)) {
      return res.status(400).json({
        message: 'Please provide a valid email address'
      })
    }

    // Optional: restrict signups to a college domain (ALLOWED_EMAIL_DOMAIN=fergusson.edu)
    const allowedDomain = (process.env.ALLOWED_EMAIL_DOMAIN || '').trim().toLowerCase()
    if (allowedDomain && !email.toLowerCase().trim().endsWith(`@${allowedDomain}`)) {
      return res.status(400).json({
        message: `Please register with your @${allowedDomain} email address`
      })
    }

    // Validate password length
    if (password.length < 6) {
      return res.status(400).json({
        message: 'Password must be at least 6 characters long'
      })
    }

    // Check if user already exists
    const existingUser = await User.findOne({
      email: email.toLowerCase().trim()
    })

    if (existingUser) {
      return res.status(400).json({
        message: 'User already exists'
      })
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10)

    // Create user
    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password: hashedPassword,
      rollNumber: rollNumber.trim(),
      course: course.trim(),
      year,
      division: division.trim(),
      graduationYear
    })

    res.status(201).json({
      message: 'User registered successfully',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    })
  } catch (error) {
    sendError(res, error, 'Registration failed')
  }
}

// Login User
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body

    // Validate login fields
    if (!email || !password) {
      return res.status(400).json({
        message: 'Email and password are required'
      })
    }

    // Find user by email (with or without leading @) or roll number
    const identifier = String(email).trim()
    const lower = identifier.toLowerCase()
    const cleanEmail = lower.replace(/^@+/, '')
    const escaped = identifier.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const user = await User.findOne({
      $or: [
        { email: lower },
        { email: `@${cleanEmail}` },
        { rollNumber: new RegExp(`^${escaped}$`, 'i') }
      ]
    })

    if (!user) {
      return res.status(401).json({
        message: 'Invalid email or password'
      })
    }

    // Compare password
    const isPasswordCorrect = await bcrypt.compare(
      password,
      user.password
    )

    if (!isPasswordCorrect) {
      return res.status(401).json({
        message: 'Invalid email or password'
      })
    }

    // Create JWT token
    const token = jwt.sign(
      {
        userId: user._id,
        role: user.role
      },
      process.env.JWT_SECRET,
      {
        expiresIn: '7d'
      }
    )

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        rollNumber: user.rollNumber,
        course: user.course,
        year: user.year,
        division: user.division,
        graduationYear: user.graduationYear,
        profileImage: user.profileImage,
        bio: user.bio,
        role: user.role
      }
    })
  } catch (error) {
    sendError(res, error, 'Login failed')
  }
}

// Request a password reset link
const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body

    if (!email) {
      return res.status(400).json({ message: 'Email is required' })
    }

    const genericResponse = {
      message: 'If an account exists for that email, a reset link has been sent.'
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() })
    if (!user) {
      return res.json(genericResponse)
    }

    const rawToken = crypto.randomBytes(32).toString('hex')
    user.resetPasswordToken = crypto.createHash('sha256').update(rawToken).digest('hex')
    user.resetPasswordExpires = new Date(Date.now() + 30 * 60 * 1000)
    await user.save()

    const clientUrl = (process.env.CLIENT_URL || 'http://localhost:5173').split(',')[0].trim()
    const link = `${clientUrl}/reset-password?token=${rawToken}`

    const mail = await sendMail({
      to: user.email,
      subject: 'Reset your HiveX password',
      text: `Hi ${user.name},\n\nUse the link below to reset your password. It expires in 30 minutes.\n\n${link}\n\nIf you did not request this, you can ignore this email.`
    })

    // In development with no SMTP configured, return the token so it can be tested.
    if (!mail.delivered && process.env.NODE_ENV !== 'production') {
      return res.json({ ...genericResponse, devResetToken: rawToken })
    }

    res.json(genericResponse)
  } catch (error) {
    sendError(res, error, 'Failed to process password reset request')
  }
}

// Set a new password using the emailed token
const resetPassword = async (req, res) => {
  try {
    const { token, newPassword } = req.body

    if (!token || !newPassword) {
      return res.status(400).json({ message: 'Token and new password are required' })
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters long' })
    }

    const hashed = crypto.createHash('sha256').update(String(token)).digest('hex')

    const user = await User.findOne({
      resetPasswordToken: hashed,
      resetPasswordExpires: { $gt: new Date() }
    }).select('+resetPasswordToken +resetPasswordExpires')

    if (!user) {
      return res.status(400).json({ message: 'Reset link is invalid or has expired' })
    }

    user.password = await bcrypt.hash(newPassword, 10)
    user.resetPasswordToken = undefined
    user.resetPasswordExpires = undefined
    await user.save()

    res.json({ message: 'Password reset successful. You can now log in.' })
  } catch (error) {
    sendError(res, error, 'Failed to reset password')
  }
}

module.exports = {
  registerUser,
  loginUser,
  forgotPassword,
  resetPassword
}