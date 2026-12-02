const express = require('express')

const {
  getLostFoundItems,
  getLostFoundItem,
  createLostFoundItem,
  markAsReturned,
  deleteLostFoundItem
} = require('../controllers/lostFoundController')

const protect = require('../middleware/authMiddleware')
const authorizeRoles = require('../middleware/roleMiddleware')

const applyIdValidation = require('../middleware/validateObjectId')

const router = express.Router()
applyIdValidation(router)

// Get all lost & found items
router.get('/', protect.optional, getLostFoundItems)

// Get single item
router.get('/:id', protect.optional, getLostFoundItem)

// Create lost & found item
router.post(
  '/',
  protect,
  createLostFoundItem
)

// Mark item as returned
router.put(
  '/:id/returned',
  protect,
  markAsReturned
)

// Owner or Super Admin: delete item
router.delete(
  '/:id',
  protect,
  deleteLostFoundItem
)

module.exports = router