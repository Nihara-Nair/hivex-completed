const express = require('express')

const {
  registerForEvent,
  registerForPost,
  getMyRegistrations,
  getEventRegistrations,
  getPostRegistrations,
  getClubRegistrations,
  getAllRegistrations,
  updateRegistrationStatus
} = require('../controllers/registrationController')

const protect = require('../middleware/authMiddleware')
const authorizeRoles = require('../middleware/roleMiddleware')

const applyIdValidation = require('../middleware/validateObjectId')

const router = express.Router()
applyIdValidation(router)

// Get logged-in student's registrations
router.get('/my', protect, getMyRegistrations)

// Super Admin: view all registrations across campus
router.get('/all', protect, authorizeRoles('super-admin'), getAllRegistrations)

// Club Admin / Super Admin: view all registrations for a club
router.get('/club/:clubId', protect, getClubRegistrations)

// Club Admin / Super Admin: view post registrations (e.g. volunteer drives)
router.get('/post/:postId', protect, getPostRegistrations)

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

// Register for a post (volunteer / event / registration post)
router.post('/post/:postId', protect, registerForPost)

// Register for an event
router.post('/:eventId', protect, registerForEvent)

module.exports = router