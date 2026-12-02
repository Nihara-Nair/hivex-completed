const sendError = require('../utils/sendError')
const RSVP = require('../models/RSVP')
const Event = require('../models/Event')
const Club = require('../models/Club')

// ==========================================
// Create or update RSVP
// ==========================================
const createOrUpdateRSVP = async (req, res) => {
  try {
    const { eventId } = req.params
    const { status } = req.body

    if (!['going', 'interested', 'not-going'].includes(status)) {
      return res.status(400).json({
        message: 'Invalid RSVP status'
      })
    }

    const event = await Event.findById(eventId)

    if (!event) {
      return res.status(404).json({
        message: 'Event not found'
      })
    }

    let rsvp = await RSVP.findOne({
      eventId,
      studentId: req.user._id
    })

    if (rsvp) {
      rsvp.status = status
      await rsvp.save()
    } else {
      rsvp = await RSVP.create({
        eventId,
        studentId: req.user._id,
        status
      })
    }

    const populatedRSVP = await RSVP.findById(rsvp._id)
      .populate('eventId', 'title date time location image')
      .populate('studentId', 'name email rollNumber')

    res.json({
      message: 'RSVP updated successfully',
      rsvp: populatedRSVP
    })
  } catch (error) {
    sendError(res, error, 'Failed to update RSVP')
  }
}

// ==========================================
// Get logged-in student's RSVPs
// ==========================================
const getMyRSVPs = async (req, res) => {
  try {
    const rsvps = await RSVP.find({
      studentId: req.user._id
    })
      .populate('eventId', 'title date time location image')
      .sort({ createdAt: -1 })

    res.json(rsvps)
  } catch (error) {
    sendError(res, error, 'Failed to fetch your RSVPs')
  }
}

// ==========================================
// Get RSVPs for an event
// ==========================================
const getEventRSVPs = async (req, res) => {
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
        message: 'You are not authorized to view these RSVPs'
      })
    }

    const rsvps = await RSVP.find({
      eventId
    })
      .populate('studentId', 'name email rollNumber year division')
      .populate('eventId', 'title date time location')
      .sort({ createdAt: -1 })

    res.json(rsvps)
  } catch (error) {
    sendError(res, error, 'Failed to fetch event RSVPs')
  }
}

module.exports = {
  createOrUpdateRSVP,
  getMyRSVPs,
  getEventRSVPs
}