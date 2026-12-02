const express = require('express')

const {
  registerForEvent,
  getMyRegistrations,
  getEventRegistrations,
  updateRegistrationStatus
} = require('../controllers/registrationController')

const protect = require('../middleware/authMiddleware')

const applyIdValidation = require('../middleware/validateObjectId')

const router = express.Router()
applyIdValidation(router)

// Get logged-in student's registrations
router.get('/my', protect, getMyRegistrations)

// Club Admin / Super Admin: view event registrations
router.get(
  '/event/:eventId',
  protect,
  getEventRegistrations
)

// Club Admin / Super Admin: approve or reject registration
router.put(
  '/:registrationId/status',
  protect,
  updateRegistrationStatus
)

// Register for an event
router.post('/:eventId', protect, registerForEvent)

module.exports = router