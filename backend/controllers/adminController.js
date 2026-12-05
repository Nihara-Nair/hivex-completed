const sendError = require('../utils/sendError')
const User = require('../models/User')
const Club = require('../models/Club')

// Get all users
const { applyPage } = require('../utils/pagination')

const getAllUsers = async (req, res) => {
  try {
    const users = await applyPage(
      req,
      User.find().select('-password').sort({ createdAt: -1 })
    )

    res.json(users)
  } catch (error) {
    sendError(res, error, 'Failed to fetch users')
  }
}


// Get all clubs with assigned admins
const getClubsWithAdmins = async (req, res) => {
  try {
    const clubs = await Club.find()
      .populate('adminId', 'name email role')
      .select('name username description icon category adminId')
      .sort({ name: 1 })

    res.json(clubs)
  } catch (error) {
    sendError(res, error, 'Failed to fetch clubs with admins')
  }
}
// Get Super Admin dashboard statistics
const getDashboardStats = async (req, res) => {
  try {
    const Post = require('../models/Post')
    const Event = require('../models/Event')
    const Registration = require('../models/Registration')
    const LostFound = require('../models/LostFound')

    const [
      totalUsers,
      totalClubs,
      totalPosts,
      totalEvents,
      totalRegistrations,
      activeLostFound
    ] = await Promise.all([
      User.countDocuments(),
      Club.countDocuments(),
      Post.countDocuments(),
      Event.countDocuments(),
      Registration.countDocuments(),
      LostFound.countDocuments({ status: 'active' })
    ])

    res.json({
      totalUsers,
      totalClubs,
      totalPosts,
      totalEvents,
      totalRegistrations,
      activeLostFound
    })
  } catch (error) {
    sendError(res, error, 'Failed to fetch dashboard statistics')
  }
}
// Change a user's role
const updateUserRole = async (req, res) => {
  try {
    const { userId } = req.params
    const { role } = req.body

    const allowedRoles = [
      'student',
      'club-admin',
      'super-admin'
    ]

    if (!allowedRoles.includes(role)) {
      return res.status(400).json({
        message: 'Invalid role'
      })
    }

    const user = await User.findById(userId)

    if (!user) {
      return res.status(404).json({
        message: 'User not found'
      })
    }

    // Prevent Super Admin from accidentally changing their own role
    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({
        message: 'You cannot change your own role'
      })
    }

    user.role = role

    await user.save()

    const updatedUser = await User.findById(user._id)
      .select('-password')

    res.json({
      message: 'User role updated successfully',
      user: updatedUser
    })
  } catch (error) {
    sendError(res, error, 'Failed to update user role')
  }
}
// Delete a user and clean up everything tied to them
const deleteUser = async (req, res) => {
  try {
    const { userId } = req.params

    if (userId === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot delete your own account' })
    }

    const user = await User.findById(userId)
    if (!user) {
      return res.status(404).json({ message: 'User not found' })
    }

    const Post = require('../models/Post')
    const Comment = require('../models/Comment')
    const Registration = require('../models/Registration')
    const RSVP = require('../models/RSVP')
    const SavedItem = require('../models/SavedItem')
    const Notification = require('../models/Notification')
    const WellnessEntry = require('../models/WellnessEntry')
    const Query = require('../models/Query')
    const LostFound = require('../models/LostFound')
    const LostFoundMessage = require('../models/LostFoundMessage')
    const ClubJoinRequest = require('../models/ClubJoinRequest')

    const lostItemIds = (await LostFound.find({ studentId: user._id }).select('_id')).map((i) => i._id)

    await Promise.all([
      Club.updateMany({ members: user._id }, { $pull: { members: user._id } }),
      Club.updateMany({ adminId: user._id }, { $set: { adminId: null } }),
      ClubJoinRequest.deleteMany({ studentId: user._id }),
      Post.updateMany({ likes: user._id }, { $pull: { likes: user._id } }),
      Comment.deleteMany({ userId: user._id }),
      Registration.deleteMany({ studentId: user._id }),
      RSVP.deleteMany({ studentId: user._id }),
      SavedItem.deleteMany({ studentId: user._id }),
      Notification.deleteMany({ studentId: user._id }),
      WellnessEntry.deleteMany({ studentId: user._id }),
      Query.deleteMany({ studentId: user._id }),
      LostFoundMessage.deleteMany({
        $or: [
          { senderId: user._id },
          { receiverId: user._id },
          { itemId: { $in: lostItemIds } }
        ]
      }),
      LostFound.deleteMany({ studentId: user._id })
    ])

    await user.deleteOne()

    res.json({ message: 'User deleted successfully' })
  } catch (error) {
    sendError(res, error, 'Failed to delete user')
  }
}

module.exports = {
  deleteUser,
  getAllUsers,
  getClubsWithAdmins,
  getDashboardStats,
  updateUserRole
}