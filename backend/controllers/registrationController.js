const sendError = require('../utils/sendError')
const Registration = require('../models/Registration')
const Event = require('../models/Event')
const Post = require('../models/Post')
const Club = require('../models/Club')
const Notification = require('../models/Notification')

const canManageClub = (user, club) =>
  !!user &&
  (user.role === 'super-admin' ||
    (user.role === 'club-admin' &&
      !!club &&
      club.adminId?.toString() === user._id.toString()))

const populateRegistration = (query) =>
  query
    .populate('eventId', 'title date time location image')
    .populate('postId', 'title type content eventDate eventTime eventLocation registrationType')
    .populate('clubId', 'name username icon')
    .populate('studentId', 'name email rollNumber year division')

const buildRegistrationFields = (req, defaultType = 'single') => {
  const body = req.body || {}
  const regType = ['single', 'team', 'ticket', 'volunteer'].includes(body.registrationType)
    ? body.registrationType
    : defaultType

  return {
    registrationType: regType,
    name: String(body.name || req.user.name || '').trim(),
    rollNumber: String(body.rollNumber || req.user.rollNumber || 'N/A').trim(),
    email: String(body.email || req.user.email || '').trim().toLowerCase(),
    year: String(body.year || req.user.year || '1st Year').trim(),
    division: String(body.division || body.className || req.user.division || 'A').trim(),
    className: String(body.className || '').trim(),
    phone: String(body.phone || '').trim(),
    teamName: regType === 'team' ? String(body.teamName || '').trim() : '',
    teamMembers: regType === 'team' && Array.isArray(body.teamMembers) ? body.teamMembers : [],
    ticketCount: regType === 'ticket' && Number(body.ticketCount) > 0 ? Number(body.ticketCount) : 1,
    passCategory: regType === 'ticket' ? String(body.passCategory || '').trim() : '',
    message: String(body.message || '').trim()
  }
}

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
      ...buildRegistrationFields(req, 'single')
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
    const populatedRegistration = await populateRegistration(
      Registration.findById(registration._id)
    )

    res.status(201).json({
      message: 'Event registration successful',
      registration: populatedRegistration
    })
  } catch (error) {
    sendError(res, error, 'Failed to register for event')
  }
}

// ==========================================
// Register student for a post (e.g. Volunteer Registration post)
// ==========================================
const registerForPost = async (req, res) => {
  try {
    const { postId } = req.params

    const post = await Post.findById(postId)
    if (!post) {
      return res.status(404).json({ message: 'Post not found' })
    }

    const acceptsRegistration =
      post.type === 'volunteer' ||
      post.type === 'event' ||
      ['volunteer', 'single', 'team', 'ticket'].includes(post.registrationType)

    if (!acceptsRegistration || post.registrationType === 'none') {
      return res.status(400).json({
        message: 'Registration is not enabled for this post'
      })
    }

    if (post.isClosed) {
      return res.status(400).json({
        message: 'Registrations are currently closed for this post'
      })
    }

    if (post.capacity > 0) {
      const taken = await Registration.countDocuments({
        postId,
        status: { $ne: 'rejected' }
      })
      if (taken >= post.capacity) {
        return res.status(400).json({
          message: 'Registration slots for this post are full'
        })
      }
    }

    const existingRegistration = await Registration.findOne({
      postId,
      studentId: req.user._id
    })

    if (existingRegistration) {
      return res.status(400).json({
        message: 'You have already registered for this post'
      })
    }

    const defaultRegType =
      ['single', 'team', 'ticket', 'volunteer'].includes(post.registrationType)
        ? post.registrationType
        : post.type === 'volunteer'
        ? 'volunteer'
        : 'single'

    const registration = await Registration.create({
      postId: post._id,
      clubId: post.clubId || null,
      studentId: req.user._id,
      ...buildRegistrationFields(req, defaultRegType)
    })

    const postLabel =
      post.title ||
      (defaultRegType === 'volunteer' ? 'Volunteer Opportunity' : 'Campus Post')

    await Notification.create({
      studentId: req.user._id,
      clubId: post.clubId || null,
      type: 'registration',
      title:
        defaultRegType === 'volunteer'
          ? 'Volunteer registration submitted'
          : 'Registration submitted',
      description: `You have successfully registered for "${postLabel}".`,
      isRead: false
    })

    if (post.clubId) {
      const postClub = await Club.findById(post.clubId).select('adminId name')
      if (postClub?.adminId && postClub.adminId.toString() !== req.user._id.toString()) {
        await Notification.create({
          studentId: postClub.adminId,
          clubId: post.clubId,
          type: 'registration',
          title:
            defaultRegType === 'volunteer'
              ? 'New volunteer registration'
              : 'New post registration',
          description: `${req.user.name} registered for "${postLabel}".`,
          isRead: false
        })
      }
    } else if (post.authorId && post.authorId.toString() !== req.user._id.toString()) {
      await Notification.create({
        studentId: post.authorId,
        clubId: null,
        type: 'registration',
        title:
          defaultRegType === 'volunteer'
            ? 'New campus volunteer registration'
            : 'New campus post registration',
        description: `${req.user.name} registered for "${postLabel}".`,
        isRead: false
      })
    }

    const populatedRegistration = await populateRegistration(
      Registration.findById(registration._id)
    )

    res.status(201).json({
      message:
        defaultRegType === 'volunteer'
          ? 'Volunteer registration successful'
          : 'Registration successful',
      registration: populatedRegistration
    })
  } catch (error) {
    sendError(res, error, 'Failed to register for post')
  }
}

// ==========================================
// Get registrations of logged-in student
// ==========================================
const getMyRegistrations = async (req, res) => {
  try {
    const registrations = await populateRegistration(
      Registration.find({
        studentId: req.user._id
      })
    ).sort({ createdAt: -1 })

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
    if (!canManageClub(req.user, club)) {
      return res.status(403).json({
        message: 'You are not authorized to view these registrations'
      })
    }

    // Get registrations
    const registrations = await populateRegistration(
      Registration.find({
        eventId
      })
    ).sort({ createdAt: -1 })

    res.json(registrations)
  } catch (error) {
    sendError(res, error, 'Failed to fetch event registrations')
  }
}

// ==========================================
// Get registrations for a post
// Club Admin / Super Admin
// ==========================================
const getPostRegistrations = async (req, res) => {
  try {
    const { postId } = req.params

    const post = await Post.findById(postId)
    if (!post) {
      return res.status(404).json({ message: 'Post not found' })
    }

    const club = post.clubId ? await Club.findById(post.clubId) : null
    if (!canManageClub(req.user, club)) {
      return res.status(403).json({
        message: 'You are not authorized to view these registrations'
      })
    }

    const registrations = await populateRegistration(
      Registration.find({ postId })
    ).sort({ createdAt: -1 })

    res.json(registrations)
  } catch (error) {
    sendError(res, error, 'Failed to fetch post registrations')
  }
}

// ==========================================
// Get all registrations for a club (Events + Posts/Volunteers)
// Club Admin / Super Admin
// ==========================================
const getClubRegistrations = async (req, res) => {
  try {
    const { clubId } = req.params
    const club = await Club.findById(clubId)
    if (!club) {
      return res.status(404).json({ message: 'Club not found' })
    }

    if (!canManageClub(req.user, club)) {
      return res.status(403).json({
        message: 'You are not authorized to view registrations for this club'
      })
    }

    const registrations = await populateRegistration(
      Registration.find({ clubId })
    ).sort({ createdAt: -1 })

    res.json(registrations)
  } catch (error) {
    sendError(res, error, 'Failed to fetch club registrations')
  }
}

// ==========================================
// Get all registrations across campus (Super Admin)
// ==========================================
const getAllRegistrations = async (req, res) => {
  try {
    if (req.user.role !== 'super-admin') {
      return res.status(403).json({
        message: 'Only super admins can view all campus registrations'
      })
    }

    const registrations = await populateRegistration(
      Registration.find()
    ).sort({ createdAt: -1 })

    res.json(registrations)
  } catch (error) {
    sendError(res, error, 'Failed to fetch registrations')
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
      .populate('postId', 'title')

    if (!registration) {
      return res.status(404).json({
        message: 'Registration not found'
      })
    }

    let club = null
    if (registration.eventId) {
      const event = await Event.findById(registration.eventId._id || registration.eventId)
      if (!event) {
        return res.status(404).json({
          message: 'Event not found'
        })
      }
      club = await Club.findById(event.clubId)
      if (!club) {
        return res.status(404).json({
          message: 'Club not found'
        })
      }
    } else if (registration.postId) {
      const post = await Post.findById(registration.postId._id || registration.postId)
      if (!post) {
        return res.status(404).json({
          message: 'Post not found'
        })
      }
      if (post.clubId) {
        club = await Club.findById(post.clubId)
        if (!club) {
          return res.status(404).json({
            message: 'Club not found'
          })
        }
      }
    } else if (registration.clubId) {
      club = await Club.findById(registration.clubId)
    }

    // Check permission (Super Admin for anything, or assigned Club Admin for their club)
    if (!canManageClub(req.user, club)) {
      return res.status(403).json({
        message: 'You are not authorized to update this registration'
      })
    }

    // Update status
    registration.status = status
    await registration.save()

    // Add approved student to the club's members list if club exists and not already present
    if (status === 'approved' && club && registration.studentId) {
      club.members = club.members || []
      const alreadyMember = club.members.some(
        (memberId) => memberId.toString() === registration.studentId.toString()
      )
      if (!alreadyMember) {
        club.members.push(registration.studentId)
        await club.save()
      }
    }

    const targetTitle =
      registration.eventId?.title ||
      registration.postId?.title ||
      'Campus Registration'

    await Notification.create({
      studentId: registration.studentId,
      clubId: registration.clubId || null,
      type: 'registration',
      title:
        status === 'approved'
          ? 'Registration approved'
          : 'Registration rejected',
      description:
        status === 'approved'
          ? `Your registration for "${targetTitle}" has been approved.`
          : `Your registration for "${targetTitle}" has been rejected.`,
      eventId: registration.eventId?._id || null,
      isRead: false
    })

    // Get updated registration
    const updatedRegistration = await populateRegistration(
      Registration.findById(registration._id)
    )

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
  registerForPost,
  getMyRegistrations,
  getEventRegistrations,
  getPostRegistrations,
  getClubRegistrations,
  getAllRegistrations,
  updateRegistrationStatus
}