const express = require('express')

const {
  getEvents,
  getClubEvents,
  createEvent,
  updateEvent,
  deleteEvent
} = require('../controllers/eventController')

const protect = require('../middleware/authMiddleware')
const authorizeRoles = require('../middleware/roleMiddleware')

const applyIdValidation = require('../middleware/validateObjectId')

const router = express.Router()
applyIdValidation(router)

// Get all events
router.get('/', getEvents)

// Get events for one club
router.get('/club/:clubId', getClubEvents)

// Create event
router.post(
  '/',
  protect,
  createEvent
)

// Super Admin / club admin: update event
router.put(
  '/:eventId',
  protect,
  updateEvent
)

// Super Admin / club admin: delete event
router.delete(
  '/:eventId',
  protect,
  deleteEvent
)

module.exports = router