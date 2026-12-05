const sendError = require('../utils/sendError')
const Notification = require('../models/Notification')

// ==========================================
// Get notifications for logged-in student
// ==========================================
const getMyNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find({
      studentId: req.user._id
    })
      .populate('clubId', 'name username icon')
      .populate('eventId', 'title date time location')
      .populate('queryId', 'question reply status')
      .populate('joinRequestId', 'status clubId studentId')
      .sort({ createdAt: -1 })

    res.json(notifications)
  } catch (error) {
    sendError(res, error, 'Failed to fetch notifications')
  }
}

// ==========================================
// Get unread notification count
// ==========================================
const getUnreadCount = async (req, res) => {
  try {
    const count = await Notification.countDocuments({
      studentId: req.user._id,
      isRead: false
    })

    res.json({
      unreadCount: count
    })
  } catch (error) {
    sendError(res, error, 'Failed to fetch unread count')
  }
}

// ==========================================
// Mark one notification as read
// ==========================================
const markAsRead = async (req, res) => {
  try {
    const notification = await Notification.findById(
      req.params.id
    )

    if (!notification) {
      return res.status(404).json({
        message: 'Notification not found'
      })
    }

    if (
      notification.studentId.toString() !==
      req.user._id.toString()
    ) {
      return res.status(403).json({
        message: 'You are not authorized to update this notification'
      })
    }

    notification.isRead = true

    await notification.save()

    res.json({
      message: 'Notification marked as read',
      notification
    })
  } catch (error) {
    sendError(res, error, 'Failed to mark notification as read')
  }
}

// ==========================================
// Mark all notifications as read
// ==========================================
const markAllAsRead = async (req, res) => {
  try {
    await Notification.updateMany(
      {
        studentId: req.user._id,
        isRead: false
      },
      {
        $set: {
          isRead: true
        }
      }
    )

    res.json({
      message: 'All notifications marked as read'
    })
  } catch (error) {
    sendError(res, error, 'Failed to mark all notifications as read')
  }
}

module.exports = {
  getMyNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead
}