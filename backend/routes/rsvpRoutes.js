const express = require('express')

const {
  createOrUpdateRSVP,
  getMyRSVPs,
  getEventRSVPs
} = require('../controllers/rsvpController')

const protect = require('../middleware/authMiddleware')

const applyIdValidation = require('../middleware/validateObjectId')

const router = express.Router()
applyIdValidation(router)

// Student: create/update RSVP
router.post('/:eventId', protect, createOrUpdateRSVP)

// Student: get own RSVPs
router.get('/my', protect, getMyRSVPs)

// Get RSVPs for an event
router.get('/event/:eventId', protect, getEventRSVPs)

module.exports = router
