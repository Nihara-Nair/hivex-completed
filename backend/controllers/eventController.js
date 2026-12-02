const Event = require('../models/Event')
const Club = require('../models/Club')
const Notification = require('../models/Notification')
const sendError = require('../utils/sendError')
const { isValidId } = require('../utils/validators')
const { applyPage } = require('../utils/pagination')

const populateEvent = (query) =>
  query
    .populate('clubId', 'name username icon')
    .populate('createdBy', 'name profileImage')

// Super admin, or the admin assigned to the event's club
const canManageClub = (user, club) =>
  user.role === 'super-admin' ||
  (user.role === 'club-admin' && club?.adminId?.toString() === user._id.toString())

// ==========================================
// Get all events
// ==========================================
const getEvents = async (req, res) => {
  try {
    const events = await applyPage(
      req,
      populateEvent(Event.find()).sort({ date: 1, time: 1 })
    )
    res.json(events)
  } catch (error) {
    sendError(res, error, 'Failed to fetch events')
  }
}

// ==========================================
// Get events for one club
// ==========================================
const getClubEvents = async (req, res) => {
  try {
    const events = await populateEvent(
      Event.find({ clubId: req.params.clubId })
    ).sort({ date: 1, time: 1 })
    res.json(events)
  } catch (error) {
    sendError(res, error, 'Failed to fetch club events')
  }
}

// ==========================================
// Create event (Super Admin or that club's admin)
// ==========================================
const createEvent = async (req, res) => {
  try {
    const {
      clubId,
      title,
      description,
      date,
      time,
      location,
      image,
      registrationRequired,
      capacity
    } = req.body

    if (!isValidId(clubId)) {
      return res.status(400).json({ message: 'A valid clubId is required' })
    }

    const club = await Club.findById(clubId)
    if (!club) {
      return res.status(404).json({ message: 'Club not found' })
    }

    if (!canManageClub(req.user, club)) {
      return res.status(403).json({
        message: 'You are not authorized to create events for this club'
      })
    }

    const event = await Event.create({
      clubId,
      title,
      description,
      date,
      time,
      location,
      image,
      registrationRequired,
      capacity,
      createdBy: req.user._id
    })

    // Notify club members
    const recipients = club.members.filter(
      (memberId) => memberId.toString() !== req.user._id.toString()
    )
    if (recipients.length > 0) {
      await Notification.insertMany(
        recipients.map((memberId) => ({
          studentId: memberId,
          clubId: club._id,
          eventId: event._id,
          type: 'event',
          title: `New event: ${event.title}`,
          description: `${club.name} scheduled "${event.title}" on ${event.date} at ${event.time}.`,
          isRead: false
        }))
      )
    }

    const populatedEvent = await populateEvent(Event.findById(event._id))

    res.status(201).json({
      message: 'Event created successfully',
      event: populatedEvent
    })
  } catch (error) {
    sendError(res, error, 'Failed to create event')
  }
}

// ==========================================
// Update event (Super Admin or that club's admin)
// ==========================================
const updateEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.eventId)
    if (!event) {
      return res.status(404).json({ message: 'Event not found' })
    }

    const club = await Club.findById(event.clubId)
    if (!canManageClub(req.user, club)) {
      return res.status(403).json({
        message: 'You are not authorized to update this event'
      })
    }

    const fields = [
      'title',
      'description',
      'date',
      'time',
      'location',
      'image',
      'registrationRequired',
      'capacity'
    ]
    fields.forEach((f) => {
      if (req.body[f] !== undefined) event[f] = req.body[f]
    })

    await event.save()

    const updatedEvent = await populateEvent(Event.findById(event._id))
    res.json({ message: 'Event updated successfully', event: updatedEvent })
  } catch (error) {
    sendError(res, error, 'Failed to update event')
  }
}

// ==========================================
// Delete event (Super Admin or that club's admin)
// ==========================================
const deleteEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.eventId)
    if (!event) {
      return res.status(404).json({ message: 'Event not found' })
    }

    const club = await Club.findById(event.clubId)
    if (!canManageClub(req.user, club)) {
      return res.status(403).json({
        message: 'You are not authorized to delete this event'
      })
    }

    const Registration = require('../models/Registration')
    const RSVP = require('../models/RSVP')
    const SavedItem = require('../models/SavedItem')

    await Promise.all([
      Registration.deleteMany({ eventId: event._id }),
      RSVP.deleteMany({ eventId: event._id }),
      SavedItem.deleteMany({ itemType: 'event', itemId: event._id }),
      Notification.deleteMany({ eventId: event._id })
    ])

    await event.deleteOne()
    res.json({ message: 'Event deleted successfully' })
  } catch (error) {
    sendError(res, error, 'Failed to delete event')
  }
}

module.exports = {
  getEvents,
  getClubEvents,
  createEvent,
  updateEvent,
  deleteEvent
}
