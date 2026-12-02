const express = require('express')

const {
  sendMessage,
  getItemMessages
} = require('../controllers/lostFoundMessageController')

const protect = require('../middleware/authMiddleware')

const applyIdValidation = require('../middleware/validateObjectId')

const router = express.Router()
applyIdValidation(router)

// Send message about an item
router.post('/:itemId', protect, sendMessage)

// Get messages for an item
router.get('/:itemId', protect, getItemMessages)

module.exports = router