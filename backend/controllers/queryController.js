const sendError = require('../utils/sendError')
const Query = require('../models/Query')
const Club = require('../models/Club')
const User = require('../models/User')
const Notification = require('../models/Notification')

// ==========================================
// Student: Ask a club a question
// ==========================================
const createQuery = async (req, res) => {
  try {
    const { clubId } = req.params
    const { question } = req.body

    if (!question || !question.trim()) {
      return res.status(400).json({
        message: 'Question cannot be empty'
      })
    }

    const club = await Club.findById(clubId)

    if (!club) {
      return res.status(404).json({
        message: 'Club not found'
      })
    }

    const query = await Query.create({
      clubId,
      studentId: req.user._id,
      question: question.trim()
    })

    if (club.adminId) {
      await Notification.create({
        studentId: club.adminId,
        clubId: club._id,
        type: 'query',
        title: `New student question for ${club.name}`,
        description: `${req.user.name} asked: "${question.trim().slice(0, 120)}"`,
        queryId: query._id,
        isRead: false
      })
    } else {
      const superAdmins = await User.find({ role: 'super-admin' }).select('_id')
      if (superAdmins.length > 0) {
        await Notification.insertMany(
          superAdmins.map((sa) => ({
            studentId: sa._id,
            clubId: club._id,
            type: 'query',
            title: `New student question for ${club.name}`,
            description: `${req.user.name} asked: "${question.trim().slice(0, 120)}"`,
            queryId: query._id,
            isRead: false
          }))
        )
      }
    }

    const populatedQuery = await Query.findById(query._id)
      .populate('clubId', 'name username icon')
      .populate('studentId', 'name email rollNumber')

    res.status(201).json({
      message: 'Question sent successfully',
      query: populatedQuery
    })
  } catch (error) {
    sendError(res, error, 'Failed to send question')
  }
}

// ==========================================
// Student: Get own questions
// ==========================================
const getMyQueries = async (req, res) => {
  try {
    const queries = await Query.find({
      studentId: req.user._id
    })
      .populate('clubId', 'name username icon')
      .sort({ createdAt: -1 })

    res.json(queries)
  } catch (error) {
    sendError(res, error, 'Failed to fetch your questions')
  }
}

// ==========================================
// Club Admin: Get club questions
// ==========================================
const getClubQueries = async (req, res) => {
  try {
    const { clubId } = req.params

    const club = await Club.findById(clubId)

    if (!club) {
      return res.status(404).json({
        message: 'Club not found'
      })
    }

    if (
      req.user.role !== 'super-admin' &&
      (
        req.user.role !== 'club-admin' ||
        club.adminId?.toString() !== req.user._id.toString()
      )
    ) {
      return res.status(403).json({
        message: 'You are not authorized to view these questions'
      })
    }

    const queries = await Query.find({ clubId })
      .populate('studentId', 'name email rollNumber year division')
      .populate('clubId', 'name username icon')
      .sort({ createdAt: -1 })

    res.json(queries)
  } catch (error) {
    sendError(res, error, 'Failed to fetch club questions')
  }
}

// ==========================================
// Club Admin: Reply to question
// ==========================================
const replyToQuery = async (req, res) => {
  try {
    const { queryId } = req.params
    const { reply } = req.body

    if (!reply || !reply.trim()) {
      return res.status(400).json({
        message: 'Reply cannot be empty'
      })
    }

    const query = await Query.findById(queryId)

    if (!query) {
      return res.status(404).json({
        message: 'Question not found'
      })
    }

    const club = await Club.findById(query.clubId)

    if (!club) {
      return res.status(404).json({
        message: 'Club not found'
      })
    }

    if (
      req.user.role !== 'super-admin' &&
      (
        req.user.role !== 'club-admin' ||
        club.adminId?.toString() !== req.user._id.toString()
      )
    ) {
      return res.status(403).json({
        message: 'You are not authorized to reply to this question'
      })
    }

    query.reply = reply.trim()
    query.status = 'answered'
    query.repliedAt = new Date()

    await query.save()

    await Notification.create({
      studentId: query.studentId,
      clubId: query.clubId,
      type: 'query',
      title: `${club.name} replied to your question`,
      description: `${club.name} replied: "${reply.trim()}"`,
      queryId: query._id,
      isRead: false
    })

    const updatedQuery = await Query.findById(query._id)
      .populate('studentId', 'name email rollNumber year division')
      .populate('clubId', 'name username icon')

    res.json({
      message: 'Reply sent successfully',
      query: updatedQuery
    })
  } catch (error) {
    sendError(res, error, 'Failed to reply to question')
  }
}

module.exports = {
  createQuery,
  getMyQueries,
  getClubQueries,
  replyToQuery
}