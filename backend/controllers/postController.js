const sendError = require('../utils/sendError')
const Post = require('../models/Post')
const Club = require('../models/Club')
const User = require('../models/User')
const Comment = require('../models/Comment')
const Registration = require('../models/Registration')
const Notification = require('../models/Notification')
const { isValidId } = require('../utils/validators')
const { applyPage } = require('../utils/pagination')

const canManagePost = (user, club) =>
  !!user &&
  (user.role === 'super-admin' ||
    (user.role === 'club-admin' &&
      !!club &&
      club.adminId?.toString() === user._id.toString()))

const attachPostCounts = async (posts) => {
  if (!Array.isArray(posts) || posts.length === 0) return []
  const postIds = posts.map((p) => p._id).filter(Boolean)

  let commentMap = {}
  let regMap = {}

  if (postIds.length > 0 && typeof Comment.aggregate === 'function') {
    try {
      const commentCounts = await Comment.aggregate([
        { $match: { postId: { $in: postIds } } },
        { $group: { _id: '$postId', count: { $sum: 1 } } }
      ])
      commentMap = Object.fromEntries(
        commentCounts.map((c) => [c._id.toString(), c.count])
      )
    } catch {
      commentMap = {}
    }
  }

  if (postIds.length > 0 && typeof Registration.aggregate === 'function') {
    try {
      const regCounts = await Registration.aggregate([
        { $match: { postId: { $in: postIds }, status: { $ne: 'rejected' } } },
        { $group: { _id: '$postId', count: { $sum: 1 } } }
      ])
      regMap = Object.fromEntries(
        regCounts.map((r) => [r._id.toString(), r.count])
      )
    } catch {
      regMap = {}
    }
  }

  return posts.map((p) => {
    const obj = typeof p.toObject === 'function' ? p.toObject() : { ...p }
    const key = obj._id?.toString()
    obj.commentsCount = key ? commentMap[key] || 0 : 0
    obj.registrationsCount = key ? regMap[key] || 0 : 0
    return obj
  })
}

// ==========================================
// Get all posts
// ==========================================
const getPosts = async (req, res) => {
  try {
    const posts = await applyPage(
      req,
      Post.find()
        .populate('authorId', 'name profileImage role')
        .populate('clubId', 'name username icon category')
        .sort({ createdAt: -1 })
    )

    res.json(await attachPostCounts(posts))
  } catch (error) {
    sendError(res, error, 'Failed to fetch posts')
  }
}

// ==========================================
// Get posts for one club
// ==========================================
const getClubPosts = async (req, res) => {
  try {
    const posts = await Post.find({
      clubId: req.params.clubId
    })
      .populate('authorId', 'name profileImage role')
      .populate('clubId', 'name username icon category')
      .sort({ createdAt: -1 })

    res.json(await attachPostCounts(posts))
  } catch (error) {
    sendError(res, error, 'Failed to fetch club posts')
  }
}

// ==========================================
// Create post (Club Admin for their club, or Super Admin for any club / campus-wide)
// ==========================================
const createPost = async (req, res) => {
  try {
    if (!['club-admin', 'super-admin'].includes(req.user.role)) {
      return res.status(403).json({
        message: 'Only club admins and super admins can create posts'
      })
    }

    const {
      clubId,
      type,
      category,
      title,
      content,
      image,
      video,
      registrationType,
      actionText,
      actionUrl,
      eventDate,
      eventTime,
      eventLocation,
      capacity
    } = req.body || {}

    const cleanContent = String(content || '').trim()
    if (!cleanContent) {
      return res.status(400).json({ message: 'Post content is required' })
    }

    const normalizedType = type === 'registration' ? 'event' : type || 'general'
    if (!['announcement', 'volunteer', 'event', 'general'].includes(normalizedType)) {
      return res.status(400).json({ message: 'Invalid post type' })
    }

    let club = null
    if (clubId && clubId !== 'all') {
      if (!isValidId(clubId)) {
        return res.status(400).json({ message: 'A valid clubId is required' })
      }

      club = await Club.findById(clubId)
      if (!club) {
        return res.status(404).json({ message: 'Club not found' })
      }

      if (
        req.user.role !== 'super-admin' &&
        club.adminId?.toString() !== req.user._id.toString()
      ) {
        return res.status(403).json({
          message: 'You are not authorized to post for this club'
        })
      }
    } else if (req.user.role === 'club-admin') {
      club = await Club.findOne({ adminId: req.user._id })
      if (!club) {
        return res.status(403).json({
          message: 'No club is assigned to your account. Please ask a Super Admin to assign your club first.'
        })
      }
    }

    let cleanRegType = String(registrationType || '').trim()
    if (cleanRegType === 'none') cleanRegType = ''
    if (normalizedType === 'volunteer' && !cleanRegType) {
      cleanRegType = 'volunteer'
    }

    let cleanActionText = String(actionText || '').trim()
    if (!cleanActionText) {
      if (cleanRegType === 'volunteer') cleanActionText = 'Register as Volunteer'
      else if (cleanRegType === 'team') cleanActionText = 'Register Team Now'
      else if (cleanRegType === 'ticket') cleanActionText = 'Buy Ticket'
      else if (cleanRegType === 'single') cleanActionText = 'Register Now'
    }
    if (!cleanRegType && (!actionUrl || actionUrl === '#')) {
      cleanActionText = ''
    }

    const cleanTitle = String(title || '').trim()
    const cleanCategory = String(category || club?.category || 'general').trim()

    const post = await Post.create({
      clubId: club ? club._id : null,
      authorId: req.user._id,
      type: normalizedType,
      category: cleanCategory,
      title: cleanTitle,
      content: cleanContent,
      image: image || '',
      video: video || '',
      registrationType: cleanRegType,
      actionText: cleanActionText,
      actionUrl: actionUrl || '',
      eventDate: eventDate || '',
      eventTime: eventTime || '',
      eventLocation: eventLocation || '',
      capacity: Number(capacity) > 0 ? Number(capacity) : 0
    })

    const notifTitle =
      cleanTitle ||
      (normalizedType === 'volunteer'
        ? `Volunteer Call${club ? ` from ${club.name}` : ''}`
        : `New Post${club ? ` from ${club.name}` : ' from Campus Admin'}`)

    // Notify club members, or all campus users for a Super Admin campus-wide broadcast
    if (club && Array.isArray(club.members) && club.members.length > 0) {
      const notifications = club.members
        .filter((memberId) => memberId.toString() !== req.user._id.toString())
        .map((memberId) => ({
          studentId: memberId,
          clubId: club._id,
          type: normalizedType === 'event' ? 'event' : 'announcement',
          title: notifTitle,
          description: cleanContent.slice(0, 200),
          isRead: false
        }))

      if (notifications.length > 0) {
        await Notification.insertMany(notifications)
      }
    } else if (!club && typeof User.find === 'function') {
      const recipients = await User.find({ _id: { $ne: req.user._id } }).select('_id')
      if (recipients.length > 0) {
        await Notification.insertMany(
          recipients.map((u) => ({
            studentId: u._id,
            clubId: null,
            type: normalizedType === 'event' ? 'event' : 'announcement',
            title: notifTitle,
            description: cleanContent.slice(0, 200),
            isRead: false
          }))
        )
      }
    }

    const populatedPost = await Post.findById(post._id)
      .populate('authorId', 'name profileImage role')
      .populate('clubId', 'name username icon category')

    const shapedPost =
      populatedPost && typeof populatedPost.toObject === 'function'
        ? { ...populatedPost.toObject(), commentsCount: 0, registrationsCount: 0 }
        : populatedPost

    res.status(201).json({
      message: 'Post created successfully',
      post: shapedPost
    })
  } catch (error) {
    sendError(res, error, 'Failed to create post')
  }
}

// ==========================================
// Toggle registration open/closed for a post
// ==========================================
const togglePostClose = async (req, res) => {
  try {
    const post = await Post.findById(req.params.postId)
    if (!post) {
      return res.status(404).json({ message: 'Post not found' })
    }

    const club = post.clubId ? await Club.findById(post.clubId) : null
    if (!canManagePost(req.user, club)) {
      return res.status(403).json({
        message: 'You are not authorized to update this post'
      })
    }

    post.isClosed = !post.isClosed
    await post.save()

    res.json({
      message: post.isClosed
        ? 'Registrations closed for this post'
        : 'Registrations reopened for this post',
      isClosed: post.isClosed,
      post
    })
  } catch (error) {
    sendError(res, error, 'Failed to update post status')
  }
}

// ==========================================
// Like / Unlike post
// ==========================================
const toggleLike = async (req, res) => {
  try {
    const post = await Post.findById(req.params.postId)

    if (!post) {
      return res.status(404).json({
        message: 'Post not found'
      })
    }

    const userId = req.user._id

    const alreadyLiked = post.likes.some(
      id => id.toString() === userId.toString()
    )

    if (alreadyLiked) {
      post.likes = post.likes.filter(
        id => id.toString() !== userId.toString()
      )
    } else {
      post.likes.push(userId)
    }

    await post.save()

    res.json({
      message: alreadyLiked
        ? 'Post unliked successfully'
        : 'Post liked successfully',
      likesCount: post.likes.length,
      liked: !alreadyLiked
    })
  } catch (error) {
    sendError(res, error, 'Failed to like/unlike post')
  }
}

// Delete a post (Super Admin or that club's admin)
const deletePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.postId)
    if (!post) {
      return res.status(404).json({
        message: 'Post not found'
      })
    }

    const club = post.clubId ? await Club.findById(post.clubId) : null
    if (!canManagePost(req.user, club)) {
      return res.status(403).json({
        message: 'You are not authorized to delete this post'
      })
    }

    const SavedItem = require('../models/SavedItem')

    await Promise.all([
      Comment.deleteMany({ postId: post._id }),
      Registration.deleteMany({ postId: post._id }),
      SavedItem.deleteMany({ itemType: 'post', itemId: post._id })
    ])

    await post.deleteOne()

    res.json({
      message: 'Post deleted successfully'
    })
  } catch (error) {
    sendError(res, error, 'Failed to delete post')
  }
}

module.exports = {
  getPosts,
  getClubPosts,
  createPost,
  toggleLike,
  togglePostClose,
  deletePost
}
