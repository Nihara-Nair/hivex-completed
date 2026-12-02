const express = require('express')

const {
  getPosts,
  getClubPosts,
  createPost,
  toggleLike,
  deletePost
} = require('../controllers/postController')

const protect = require('../middleware/authMiddleware')
const authorizeRoles = require('../middleware/roleMiddleware')

const applyIdValidation = require('../middleware/validateObjectId')

const router = express.Router()
applyIdValidation(router)

// Get all posts
router.get('/', getPosts)

// Get posts for one club
router.get('/club/:clubId', getClubPosts)

// Create a post
router.post('/', protect, createPost)

// Like / Unlike a post
router.post('/:postId/like', protect, toggleLike)

// Super Admin / club admin: delete a post
router.delete(
  '/:postId',
  protect,
  deletePost
)

module.exports = router