const express = require('express')

const {
  getPosts,
  getClubPosts,
  createPost,
  toggleLike,
  togglePostClose,
  deletePost
} = require('../controllers/postController')

const protect = require('../middleware/authMiddleware')

const applyIdValidation = require('../middleware/validateObjectId')

const router = express.Router()
applyIdValidation(router)

// Get all posts
router.get('/', getPosts)

// Get posts for one club
router.get('/club/:clubId', getClubPosts)

// Create a post (Club Admin / Super Admin)
router.post('/', protect, createPost)

// Like / Unlike a post
router.post('/:postId/like', protect, toggleLike)

// Toggle open/closed registration status on a post
router.patch('/:postId/toggle-close', protect, togglePostClose)

// Super Admin / club admin: delete a post
router.delete(
  '/:postId',
  protect,
  deletePost
)

module.exports = router