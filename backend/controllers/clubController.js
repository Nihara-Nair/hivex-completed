const Club = require('../models/Club')
const User = require('../models/User')
const ClubJoinRequest = require('../models/ClubJoinRequest')
const Notification = require('../models/Notification')
const sendError = require('../utils/sendError')
const { isValidId } = require('../utils/validators')

const normalizeUsername = (value) =>
  String(value || '').trim().toLowerCase().replace(/^@+/, '')

// Members' names/emails are only visible to super admins and the club's own admin.
const canSeeMembers = (user, club) =>
  !!user &&
  (user.role === 'super-admin' ||
    club.adminId?._id?.toString() === user._id.toString() ||
    club.adminId?.toString() === user._id.toString())

const canManageClub = (user, club) =>
  !!user &&
  (user.role === 'super-admin' ||
    (user.role === 'club-admin' &&
      (club.adminId?._id?.toString() === user._id.toString() ||
        club.adminId?.toString() === user._id.toString())))

const shapeClub = (club, user) => {
  const obj = club.toObject()
  if (!canSeeMembers(user, club)) {
    // Public view: ids only (keeps .length working on the frontend)
    obj.members = (club.members || []).map((m) => m._id || m)
  }
  obj.memberCount = (club.members || []).length
  return obj
}

// ==========================================
// Get all clubs (public; member details only for admins)
// ==========================================
const getClubs = async (req, res) => {
  try {
    const clubs = await Club.find()
      .populate('adminId', 'name email')
      .populate('members', 'name email rollNumber course year division')
      .sort({ name: 1 })

    res.json(clubs.map((club) => shapeClub(club, req.user)))
  } catch (error) {
    sendError(res, error, 'Failed to fetch clubs')
  }
}

// ==========================================
// Get single club
// ==========================================
const getClubById = async (req, res) => {
  try {
    const club = await Club.findById(req.params.id)
      .populate('adminId', 'name email')
      .populate('members', 'name email rollNumber course year division')

    if (!club) {
      return res.status(404).json({ message: 'Club not found' })
    }

    res.json(shapeClub(club, req.user))
  } catch (error) {
    sendError(res, error, 'Failed to fetch club')
  }
}

// ==========================================
// Create club (Super Admin)
// ==========================================
const createClub = async (req, res) => {
  try {
    const { name, description, icon, category } = req.body
    const username = normalizeUsername(req.body.username)

    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Club name is required' })
    }
    if (!username) {
      return res.status(400).json({ message: 'Club username is required' })
    }

    const existing = await Club.findOne({
      $or: [{ name: name.trim() }, { username }]
    })
    if (existing) {
      return res.status(400).json({ message: 'Club already exists' })
    }

    const club = await Club.create({
      name: name.trim(),
      username,
      description,
      icon,
      category
    })

    res.status(201).json({ message: 'Club created successfully', club })
  } catch (error) {
    sendError(res, error, 'Failed to create club')
  }
}

// ==========================================
// Update club (Super Admin)
// ==========================================
const updateClub = async (req, res) => {
  try {
    const club = await Club.findById(req.params.id)
    if (!club) {
      return res.status(404).json({ message: 'Club not found' })
    }

    const { name, description, icon, category } = req.body

    if (name !== undefined) {
      if (!name.trim()) {
        return res.status(400).json({ message: 'Club name cannot be empty' })
      }
      const clash = await Club.findOne({ name: name.trim(), _id: { $ne: club._id } })
      if (clash) return res.status(400).json({ message: 'Another club already uses this name' })
      club.name = name.trim()
    }

    if (req.body.username !== undefined) {
      const username = normalizeUsername(req.body.username)
      if (!username) {
        return res.status(400).json({ message: 'Club username cannot be empty' })
      }
      const clash = await Club.findOne({ username, _id: { $ne: club._id } })
      if (clash) return res.status(400).json({ message: 'Another club already uses this username' })
      club.username = username
    }

    if (description !== undefined) club.description = description
    if (icon !== undefined) club.icon = icon
    if (category !== undefined) club.category = category

    await club.save()
    res.json({ message: 'Club updated successfully', club })
  } catch (error) {
    sendError(res, error, 'Failed to update club')
  }
}

// ==========================================
// Delete club + everything attached to it (Super Admin)
// ==========================================
const deleteClub = async (req, res) => {
  try {
    const club = await Club.findById(req.params.id)
    if (!club) {
      return res.status(404).json({ message: 'Club not found' })
    }

    const Post = require('../models/Post')
    const Comment = require('../models/Comment')
    const Event = require('../models/Event')
    const Registration = require('../models/Registration')
    const RSVP = require('../models/RSVP')
    const SavedItem = require('../models/SavedItem')
    const Query = require('../models/Query')

    const clubName = club.name
    const memberIds = (club.members || []).filter(
      (memberId) => memberId.toString() !== req.user._id.toString()
    )

    const postIds = (await Post.find({ clubId: club._id }).select('_id')).map((p) => p._id)
    const eventIds = (await Event.find({ clubId: club._id }).select('_id')).map((e) => e._id)

    await Promise.all([
      Comment.deleteMany({ postId: { $in: postIds } }),
      SavedItem.deleteMany({
        $or: [
          { itemType: 'post', itemId: { $in: postIds } },
          { itemType: 'event', itemId: { $in: eventIds } }
        ]
      }),
      Registration.deleteMany({ eventId: { $in: eventIds } }),
      RSVP.deleteMany({ eventId: { $in: eventIds } }),
      Post.deleteMany({ clubId: club._id }),
      Event.deleteMany({ clubId: club._id }),
      Query.deleteMany({ clubId: club._id }),
      ClubJoinRequest.deleteMany({ clubId: club._id }),
      Notification.deleteMany({ clubId: club._id })
    ])

    await club.deleteOne()

    if (memberIds.length > 0) {
      await Notification.insertMany(
        memberIds.map((memberId) => ({
          studentId: memberId,
          clubId: null,
          type: 'announcement',
          title: `Club deleted: ${clubName}`,
          description: `The club "${clubName}" that you were a member of has been removed by the administration.`,
          isRead: false
        }))
      )
    }

    res.json({ message: 'Club deleted successfully' })
  } catch (error) {
    sendError(res, error, 'Failed to delete club')
  }
}

// ==========================================
// Assign a club admin (Super Admin)
// ==========================================
const assignClubAdmin = async (req, res) => {
  try {
    const { adminId } = req.body
    const { clubId } = req.params

    if (!isValidId(adminId)) {
      return res.status(400).json({ message: 'A valid adminId is required' })
    }

    const club = await Club.findById(clubId)
    if (!club) {
      return res.status(404).json({ message: 'Club not found' })
    }

    const user = await User.findById(adminId)
    if (!user) {
      return res.status(404).json({ message: 'User not found' })
    }

    if (user.role === 'super-admin') {
      return res.status(400).json({ message: 'A super admin cannot be assigned as a club admin' })
    }

    // One club per admin
    const otherClub = await Club.findOne({ adminId: user._id, _id: { $ne: club._id } })
    if (otherClub) {
      return res.status(400).json({
        message: `This user already manages "${otherClub.name}". Remove them from that club first.`
      })
    }

    // Auto-promote a student so assignment is a single step
    if (user.role !== 'club-admin') {
      user.role = 'club-admin'
      await user.save()
    }

    club.adminId = user._id
    await club.save()

    res.json({
      message: 'Club admin assigned successfully',
      club: { id: club._id, name: club.name, adminId: club.adminId }
    })
  } catch (error) {
    sendError(res, error, 'Failed to assign club admin')
  }
}

// ==========================================
// Remove a club admin (Super Admin)
// ==========================================
const removeClubAdmin = async (req, res) => {
  try {
    const club = await Club.findById(req.params.clubId)
    if (!club) {
      return res.status(404).json({ message: 'Club not found' })
    }

    if (!club.adminId) {
      return res.status(400).json({ message: 'This club has no assigned admin' })
    }

    club.adminId = null
    await club.save()

    res.json({
      message: 'Club admin removed successfully',
      club: { id: club._id, name: club.name, adminId: null }
    })
  } catch (error) {
    sendError(res, error, 'Failed to remove club admin')
  }
}

// ==========================================
// Request to join a club (Student)
// ==========================================
const joinClub = async (req, res) => {
  try {
    const club = await Club.findById(req.params.clubId)
    if (!club) {
      return res.status(404).json({ message: 'Club not found' })
    }

    const alreadyMember = (club.members || []).some(
      (memberId) => memberId.toString() === req.user._id.toString()
    )
    if (alreadyMember) {
      return res.status(400).json({ message: 'You are already a member of this club' })
    }

    const message = String(req.body?.message || '').trim()
    let joinRequest = await ClubJoinRequest.findOne({
      clubId: club._id,
      studentId: req.user._id
    })

    if (joinRequest) {
      if (joinRequest.status === 'pending') {
        return res.status(400).json({
          message: 'Your join request for this club is already pending approval'
        })
      }
      joinRequest.status = 'pending'
      joinRequest.message = message
      joinRequest.reviewedBy = null
      joinRequest.reviewedAt = null
      await joinRequest.save()
    } else {
      joinRequest = await ClubJoinRequest.create({
        clubId: club._id,
        studentId: req.user._id,
        status: 'pending',
        message
      })
    }

    const studentLabel = req.user.rollNumber
      ? `${req.user.name} (${req.user.rollNumber})`
      : req.user.name

    const adminId = club.adminId?._id || club.adminId
    if (adminId && adminId.toString() !== req.user._id.toString()) {
      await Notification.create({
        studentId: adminId,
        clubId: club._id,
        joinRequestId: joinRequest._id,
        type: 'membership',
        title: `New join request for ${club.name}`,
        description: `${studentLabel} requested to join ${club.name}.`,
        isRead: false
      })
    } else if (!adminId) {
      const superAdmins = await User.find({ role: 'super-admin' }).select('_id')
      if (superAdmins.length > 0) {
        await Notification.insertMany(
          superAdmins.map((sa) => ({
            studentId: sa._id,
            clubId: club._id,
            joinRequestId: joinRequest._id,
            type: 'membership',
            title: `New join request for ${club.name}`,
            description: `${studentLabel} requested to join ${club.name}.`,
            isRead: false
          }))
        )
      }
    }

    const populatedRequest = await ClubJoinRequest.findById(joinRequest._id)
      .populate('clubId', 'name username icon')
      .populate('studentId', 'name email rollNumber course year division')

    res.status(201).json({
      message: 'Join request sent to club admin',
      status: 'pending',
      clubId: club._id,
      clubName: club.name,
      joinRequest: populatedRequest
    })
  } catch (error) {
    sendError(res, error, 'Failed to send join request')
  }
}

// ==========================================
// Leave a club (Student)
// ==========================================
const leaveClub = async (req, res) => {
  try {
    const club = await Club.findById(req.params.clubId)
    if (!club) {
      return res.status(404).json({ message: 'Club not found' })
    }

    const isMember = (club.members || []).some(
      (memberId) => memberId.toString() === req.user._id.toString()
    )
    if (!isMember) {
      return res.status(400).json({ message: 'You are not a member of this club' })
    }

    club.members = club.members.filter(
      (memberId) => memberId.toString() !== req.user._id.toString()
    )
    await club.save()

    await ClubJoinRequest.deleteMany({
      clubId: club._id,
      studentId: req.user._id
    })

    res.json({ message: 'Left club successfully', clubId: club._id, clubName: club.name })
  } catch (error) {
    sendError(res, error, 'Failed to leave club')
  }
}

// ==========================================
// Clubs joined by logged-in user
// ==========================================
const getMyClubs = async (req, res) => {
  try {
    const clubs = await Club.find({ members: req.user._id })
      .populate('adminId', 'name email')
      .select('name username description icon category adminId')

    res.json(clubs)
  } catch (error) {
    sendError(res, error, 'Failed to fetch your clubs')
  }
}

// ==========================================
// Student's own club join requests
// ==========================================
const getMyJoinRequests = async (req, res) => {
  try {
    const requests = await ClubJoinRequest.find({ studentId: req.user._id })
      .populate('clubId', 'name username icon')
      .sort({ createdAt: -1 })

    res.json(requests)
  } catch (error) {
    sendError(res, error, 'Failed to fetch your join requests')
  }
}

// ==========================================
// Club Admin / Super Admin: Get join requests for a club
// ==========================================
const getClubJoinRequests = async (req, res) => {
  try {
    const club = await Club.findById(req.params.clubId)
    if (!club) {
      return res.status(404).json({ message: 'Club not found' })
    }

    if (!canManageClub(req.user, club)) {
      return res.status(403).json({
        message: 'You are not authorized to view join requests for this club'
      })
    }

    const requests = await ClubJoinRequest.find({ clubId: club._id })
      .populate('studentId', 'name email rollNumber course year division profileImage')
      .populate('reviewedBy', 'name')
      .sort({ createdAt: -1 })

    res.json(requests)
  } catch (error) {
    sendError(res, error, 'Failed to fetch club join requests')
  }
}

// ==========================================
// Club Admin / Super Admin: Accept or reject join request
// ==========================================
const respondToJoinRequest = async (req, res) => {
  try {
    const { requestId } = req.params
    const { status } = req.body

    if (!['accepted', 'rejected'].includes(status)) {
      return res.status(400).json({ message: 'Status must be accepted or rejected' })
    }

    const joinRequest = await ClubJoinRequest.findById(requestId)
    if (!joinRequest) {
      return res.status(404).json({ message: 'Join request not found' })
    }

    const club = await Club.findById(joinRequest.clubId)
    if (!club) {
      return res.status(404).json({ message: 'Club not found' })
    }

    if (!canManageClub(req.user, club)) {
      return res.status(403).json({
        message: 'You are not authorized to review join requests for this club'
      })
    }

    if (joinRequest.status !== 'pending') {
      return res.status(400).json({
        message: `Join request has already been ${joinRequest.status}`
      })
    }

    joinRequest.status = status
    joinRequest.reviewedBy = req.user._id
    joinRequest.reviewedAt = new Date()
    await joinRequest.save()

    if (status === 'accepted') {
      club.members = club.members || []
      const alreadyMember = club.members.some(
        (memberId) => memberId.toString() === joinRequest.studentId.toString()
      )
      if (!alreadyMember) {
        club.members.push(joinRequest.studentId)
        await club.save()
      }
    }

    await Notification.create({
      studentId: joinRequest.studentId,
      clubId: club._id,
      joinRequestId: joinRequest._id,
      type: 'membership',
      title:
        status === 'accepted'
          ? `Club join request accepted: ${club.name}`
          : `Club join request rejected: ${club.name}`,
      description:
        status === 'accepted'
          ? `Your request to join "${club.name}" has been accepted! Your name is now listed under club members.`
          : `Your request to join "${club.name}" has been rejected by the club admin.`,
      isRead: false
    })

    await Notification.updateMany(
      {
        joinRequestId: joinRequest._id,
        studentId: { $ne: joinRequest.studentId },
        isRead: false
      },
      { $set: { isRead: true } }
    )

    const populatedRequest = await ClubJoinRequest.findById(joinRequest._id)
      .populate('studentId', 'name email rollNumber course year division profileImage')
      .populate('clubId', 'name username icon')
      .populate('reviewedBy', 'name')

    const populatedClub = await Club.findById(club._id)
      .populate('adminId', 'name email')
      .populate('members', 'name email rollNumber course year division')

    const shapedClub =
      populatedClub && typeof populatedClub.toObject === 'function'
        ? shapeClub(populatedClub, req.user)
        : populatedClub

    res.json({
      message: `Join request ${status}`,
      joinRequest: populatedRequest,
      club: shapedClub
    })
  } catch (error) {
    sendError(res, error, 'Failed to review join request')
  }
}

// ==========================================
// Club Admin / Super Admin: Remove a member from club
// ==========================================
const removeClubMember = async (req, res) => {
  try {
    const { clubId, userId } = req.params

    const club = await Club.findById(clubId)
    if (!club) {
      return res.status(404).json({ message: 'Club not found' })
    }

    if (!canManageClub(req.user, club)) {
      return res.status(403).json({
        message: 'You are not authorized to remove members from this club'
      })
    }

    const isMember = (club.members || []).some(
      (memberId) => memberId.toString() === userId.toString()
    )
    if (!isMember) {
      return res.status(404).json({ message: 'Student is not a member of this club' })
    }

    club.members = club.members.filter(
      (memberId) => memberId.toString() !== userId.toString()
    )
    await club.save()

    await ClubJoinRequest.deleteMany({
      clubId: club._id,
      studentId: userId
    })

    res.json({
      message: 'Member removed from club',
      clubId: club._id,
      userId
    })
  } catch (error) {
    sendError(res, error, 'Failed to remove member from club')
  }
}

module.exports = {
  getClubs,
  getClubById,
  createClub,
  updateClub,
  deleteClub,
  assignClubAdmin,
  removeClubAdmin,
  joinClub,
  leaveClub,
  getMyClubs,
  getMyJoinRequests,
  getClubJoinRequests,
  respondToJoinRequest,
  removeClubMember
}
