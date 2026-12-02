const sendError = require('../utils/sendError')
const User = require('../models/User')
const bcrypt = require('bcryptjs')

// Get logged-in user's profile
const getMyProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .select('-password')

    if (!user) {
      return res.status(404).json({
        message: 'User not found'
      })
    }

    res.json(user)
  } catch (error) {
    sendError(res, error, 'Failed to fetch profile')
  }
}


// Update logged-in user's profile
const updateMyProfile = async (req, res) => {
  try {
    const {
      name,
      rollNumber,
      course,
      year,
      division,
      graduationYear,
      profileImage,
      bio
    } = req.body

    const user = await User.findById(req.user._id)

    if (!user) {
      return res.status(404).json({
        message: 'User not found'
      })
    }

    // Update only the fields provided
    if (name !== undefined) user.name = name
    if (rollNumber !== undefined) user.rollNumber = rollNumber
    if (course !== undefined) user.course = course
    if (year !== undefined) user.year = year
    if (division !== undefined) user.division = division

    if (graduationYear !== undefined) {
      user.graduationYear = graduationYear
    }

    if (profileImage !== undefined) {
      user.profileImage = profileImage
    }

    if (bio !== undefined) {
      user.bio = bio
    }

    await user.save()

    const updatedUser = await User.findById(user._id)
      .select('-password')

    res.json({
      message: 'Profile updated successfully',
      user: updatedUser
    })
  } catch (error) {
    sendError(res, error, 'Failed to update profile')
  }
}


// Change logged-in user's password
const changePassword = async (req, res) => {
  try {
    const {
      currentPassword,
      newPassword
    } = req.body

    // Check required fields
    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        message: 'Current password and new password are required'
      })
    }

    // Check new password length
    if (newPassword.length < 6) {
      return res.status(400).json({
        message: 'New password must be at least 6 characters long'
      })
    }

    // Find current user
    const user = await User.findById(req.user._id)

    if (!user) {
      return res.status(404).json({
        message: 'User not found'
      })
    }

    // Verify current password
    const isCurrentPasswordCorrect = await bcrypt.compare(
      currentPassword,
      user.password
    )

    if (!isCurrentPasswordCorrect) {
      return res.status(400).json({
        message: 'Current password is incorrect'
      })
    }

    // Prevent using the same password
    const isSamePassword = await bcrypt.compare(
      newPassword,
      user.password
    )

    if (isSamePassword) {
      return res.status(400).json({
        message: 'New password must be different from current password'
      })
    }

    // Hash new password
    user.password = await bcrypt.hash(newPassword, 10)

    await user.save()

    res.json({
      message: 'Password changed successfully'
    })
  } catch (error) {
    sendError(res, error, 'Failed to change password')
  }
}


module.exports = {
  getMyProfile,
  updateMyProfile,
  changePassword
}