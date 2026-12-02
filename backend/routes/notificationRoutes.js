const express = require('express')

const {
  getMyNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead
} = require('../controllers/notificationController')

const protect = require('../middleware/authMiddleware')

const applyIdValidation = require('../middleware/validateObjectId')

const router = express.Router()
applyIdValidation(router)

// Get logged-in student's notifications
router.get('/my', protect, getMyNotifications)

// Get unread count
router.get('/unread-count', protect, getUnreadCount)

// Mark one as read
router.put('/:id/read', protect, markAsRead)

// Mark all as read
router.put('/read-all', protect, markAllAsRead)

module.exports = router