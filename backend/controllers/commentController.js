const sendError = require('../utils/sendError')
const Comment = require('../models/Comment')
const Post = require('../models/Post')

// Add a comment
const addComment = async (req, res) => {
  try {
    const { content } = req.body
    const { postId } = req.params

    const post = await Post.findById(postId)

    if (!post) {
      return res.status(404).json({
        message: 'Post not found'
      })
    }

    if (!content || !content.trim()) {
      return res.status(400).json({
        message: 'Comment cannot be empty'
      })
    }

    const comment = await Comment.create({
      postId,
      userId: req.user._id,
      content: content.trim()
    })

    const populatedComment = await Comment.findById(comment._id)
      .populate('userId', 'name profileImage')

    res.status(201).json({
      message: 'Comment added successfully',
      comment: populatedComment
    })
  } catch (error) {
    sendError(res, error, 'Failed to add comment')
  }
}

// Get comments for a post
const getComments = async (req, res) => {
  try {
    const comments = await Comment.find({
      postId: req.params.postId
    })
      .populate('userId', 'name profileImage')
      .sort({ createdAt: 1 })

    res.json(comments)
  } catch (error) {
    sendError(res, error, 'Failed to fetch comments')
  }
}

// Super Admin: delete a comment
const deleteComment = async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.commentId)

    if (!comment) {
      return res.status(404).json({
        message: 'Comment not found'
      })
    }

    const isOwner = comment.userId.toString() === req.user._id.toString()
    if (!isOwner && req.user.role !== 'super-admin') {
      return res.status(403).json({
        message: 'You can only delete your own comments'
      })
    }

    await comment.deleteOne()

    res.json({
      message: 'Comment deleted successfully'
    })
  } catch (error) {
    sendError(res, error, 'Failed to delete comment')
  }
}

module.exports = {
  addComment,
  getComments,
  deleteComment
}