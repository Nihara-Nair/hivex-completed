const sendError = require('../utils/sendError')
const Registration = require('../models/Registration')
const Event = require('../models/Event')
const Club = require('../models/Club')
const Notification = require('../models/Notification')

// ==========================================
// Register student for an event
// ==========================================
const registerForEvent = async (req, res) => {
  try {
    const { eventId } = req.params

    // Check if event exists
    const event = await Event.findById(eventId)

    if (!event) {
      return res.status(404).json({
        message: 'Event not found'
      })
    }

    // Check if registration is required
    if (!event.registrationRequired) {
      return res.status(400).json({
        message: 'Registration is not required for this event'
      })
    }

    // Check capacity (0 = unlimited)
    if (event.capacity > 0) {
      const taken = await Registration.countDocuments({
        eventId,
        status: { $ne: 'rejected' }
      })
      if (taken >= event.capacity) {
        return res.status(400).json({
          message: 'This event is full'
        })
      }
    }

    // Check if student already registered
    const existingRegistration = await Registration.findOne({
      eventId,
      studentId: req.user._id
    })

    if (existingRegistration) {
      return res.status(400).json({
        message: 'You have already registered for this event'
      })
    }

    // Create registration
    const registration = await Registration.create({
      eventId,
      clubId: event.clubId,
      studentId: req.user._id,
      name: req.user.name,
      rollNumber: req.user.rollNumber,
      email: req.user.email,
      year: req.user.year,
      division: req.user.division
    })

    await Notification.create({
  studentId: req.user._id,
  clubId: event.clubId,
  type: 'registration',
  title: 'Event registration successful',
  description: `You have successfully registered for "${event.title}".`,
  eventId: event._id,
  isRead: false
})

    // Let the club admin know someone registered
    const eventClub = await Club.findById(event.clubId).select('adminId name')
    if (eventClub?.adminId && eventClub.adminId.toString() !== req.user._id.toString()) {
      await Notification.create({
        studentId: eventClub.adminId,
        clubId: event.clubId,
        type: 'registration',
        title: 'New event registration',
        description: `${req.user.name} registered for "${event.title}".`,
        eventId: event._id,
        isRead: false
      })
    }

    // Get populated registration
    const populatedRegistration = await Registration.findById(
      registration._id
    )
      .populate('eventId', 'title date time location')
      .populate('clubId', 'name username icon')
      .populate('studentId', 'name email rollNumber year division')

    res.status(201).json({
      message: 'Event registration successful',
      registration: populatedRegistration
    })
  } catch (error) {
    sendError(res, error, 'Failed to register for event')
  }
}

// ==========================================
// Get registrations of logged-in student
// ==========================================
const getMyRegistrations = async (req, res) => {
  try {
    const registrations = await Registration.find({
      studentId: req.user._id
    })
      .populate('eventId', 'title date time location image')
      .populate('clubId', 'name username icon')
      .sort({ createdAt: -1 })

    res.json(registrations)
  } catch (error) {
    sendError(res, error, 'Failed to fetch registrations')
  }
}

// ==========================================
// Get registrations for an event
// Club Admin / Super Admin
// ==========================================
const getEventRegistrations = async (req, res) => {
  try {
    const { eventId } = req.params

    // Check if event exists
    const event = await Event.findById(eventId)

    if (!event) {
      return res.status(404).json({
        message: 'Event not found'
      })
    }

    // Find the club
    const club = await Club.findById(event.clubId)

    if (!club) {
      return res.status(404).json({
        message: 'Club not found'
      })
    }

    // Check permission
    if (
      req.user.role !== 'super-admin' &&
      (
        req.user.role !== 'club-admin' ||
        club.adminId?.toString() !== req.user._id.toString()
      )
    ) {
      return res.status(403).json({
        message: 'You are not authorized to view these registrations'
      })
    }

    // Get registrations
    const registrations = await Registration.find({
      eventId
    })
      .populate('studentId', 'name email rollNumber year division')
      .populate('eventId', 'title date time location')
      .sort({ createdAt: -1 })

    res.json(registrations)
  } catch (error) {
    sendError(res, error, 'Failed to fetch event registrations')
  }
}

// ==========================================
// Update registration status
// Club Admin / Super Admin
// ==========================================
const updateRegistrationStatus = async (req, res) => {
  try {
    const { registrationId } = req.params
    const { status } = req.body

    // Validate status
    if (!['pending', 'approved', 'rejected'].includes(status)) {
      return res.status(400).json({
        message: 'Invalid status'
      })
    }

    // Find registration
    const registration = await Registration.findById(registrationId)
  .populate('eventId', 'title')

    if (!registration) {
      return res.status(404).json({
        message: 'Registration not found'
      })
    }

    // Find event
    const event = await Event.findById(registration.eventId)

    if (!event) {
      return res.status(404).json({
        message: 'Event not found'
      })
    }

    // Find club
    const club = await Club.findById(event.clubId)

    if (!club) {
      return res.status(404).json({
        message: 'Club not found'
      })
    }

    // Check permission
    if (
      req.user.role !== 'super-admin' &&
      (
        req.user.role !== 'club-admin' ||
        club.adminId?.toString() !== req.user._id.toString()
      )
    ) {
      return res.status(403).json({
        message: 'You are not authorized to update this registration'
      })
    }

    // Update status
    registration.status = status

    await registration.save()

    await Notification.create({
  studentId: registration.studentId,
  clubId: registration.clubId,
  type: 'registration',
  title:
    status === 'approved'
      ? 'Event registration approved'
      : 'Event registration rejected',
  description:
    status === 'approved'
      ? `Your registration for "${registration.eventId.title}" has been approved.`
      : `Your registration for "${registration.eventId.title}" has been rejected.`,
  eventId: registration.eventId._id,
  isRead: false
})

    // Get updated registration
    const updatedRegistration = await Registration.findById(
      registration._id
    )
      .populate('studentId', 'name email rollNumber year division')
      .populate('eventId', 'title date time location')
      .populate('clubId', 'name username icon')

    res.json({
      message: 'Registration status updated successfully',
      registration: updatedRegistration
    })
  } catch (error) {
    sendError(res, error, 'Failed to update registration status')
  }
}

// ==========================================
// Export controllers
// ==========================================
module.exports = {
  registerForEvent,
  getMyRegistrations,
  getEventRegistrations,
  updateRegistrationStatus
}