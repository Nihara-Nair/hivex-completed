const express = require('express')

const {
  createOrUpdateEntry,
  getMyEntries,
  getEntryByDate
} = require('../controllers/wellnessController')

const protect = require('../middleware/authMiddleware')

const applyIdValidation = require('../middleware/validateObjectId')

const router = express.Router()
applyIdValidation(router)

// Create or update wellness entry
router.post('/', protect, createOrUpdateEntry)

// Get all my wellness entries
router.get('/my', protect, getMyEntries)

// Get my entry for a specific date
router.get('/date/:date', protect, getEntryByDate)

module.exports = router