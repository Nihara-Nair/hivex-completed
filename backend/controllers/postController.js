const sendError = require('../utils/sendError')
const Post = require('../models/Post')
const Club = require('../models/Club')
const Notification = require('../models/Notification')
const { isValidId } = require('../utils/validators')
const { applyPage } = require('../utils/pagination')

// ==========================================
// Get all posts
// ==========================================
const getPosts = async (req, res) => {
  try {
    const posts = await applyPage(
      req,
      Post.find()
        .populate('authorId', 'name profileImage')
        .populate('clubId', 'name username icon')
        .sort({ createdAt: -1 })
    )

    res.json(posts)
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
      .populate('authorId', 'name profileImage')
      .populate('clubId', 'name username icon')
      .sort({ createdAt: -1 })

    res.json(posts)
  } catch (error) {
    sendError(res, error, 'Failed to fetch club posts')
  }
}

// ==========================================
// Create post
// ==========================================
const createPost = async (req, res) => {
  try {
    const {
      clubId,
      type,
      title,
      content,
      image,
      actionText,
      actionUrl,
      eventDate,
      eventTime,
      eventLocation
    } = req.body

    if (!isValidId(clubId)) {
      return res.status(400).json({ message: 'A valid clubId is required' })
    }

    // Find the club BEFORE using club.members
    const club = await Club.findById(clubId)

    if (!club) {
      return res.status(404).json({
        message: 'Club not found'
      })
    }

    // Only Super Admin or assigned Club Admin can post
    if (
      req.user.role !== 'super-admin' &&
      club.adminId?.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        message: 'You are not authorized to post for this club'
      })
    }

    // Create the post
    const post = await Post.create({
      clubId,
      authorId: req.user._id,
      type,
      title,
      content,
      image,
      actionText,
      actionUrl,
      eventDate,
      eventTime,
      eventLocation
    })

    // ==========================================
    // Notify club members
    // ==========================================
    if (club.members.length > 0) {
      const notifications = club.members
        .filter(
          memberId =>
            memberId.toString() !== req.user._id.toString()
        )
        .map(memberId => ({
          studentId: memberId,
          clubId: club._id,
          type: type === 'event' ? 'event' : 'announcement',
          title: title,
          description: content,
          isRead: false
        }))

      if (notifications.length > 0) {
        await Notification.insertMany(notifications)
      }
    }

    // Populate the created post
    const populatedPost = await Post.findById(post._id)
      .populate('authorId', 'name profileImage')
      .populate('clubId', 'name username icon')

    res.status(201).json({
      message: 'Post created successfully',
      post: populatedPost
    })
  } catch (error) {
    sendError(res, error, 'Failed to create post')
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

    const club = await Club.findById(post.clubId)
    const isClubAdmin =
      req.user.role === 'club-admin' &&
      club?.adminId?.toString() === req.user._id.toString()

    if (req.user.role !== 'super-admin' && !isClubAdmin) {
      return res.status(403).json({
        message: 'You are not authorized to delete this post'
      })
    }

    const Comment = require('../models/Comment')
    const SavedItem = require('../models/SavedItem')

    await Promise.all([
      Comment.deleteMany({ postId: post._id }),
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
  deletePost
}
