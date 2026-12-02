const express = require('express')

const {
  addComment,
  getComments,
  deleteComment
} = require('../controllers/commentController')

const protect = require('../middleware/authMiddleware')
const authorizeRoles = require('../middleware/roleMiddleware')

const applyIdValidation = require('../middleware/validateObjectId')

const router = express.Router()
applyIdValidation(router)

// Add comment
router.post(
  '/:postId',
  protect,
  addComment
)

// Get comments
router.get(
  '/:postId',
  getComments
)

// Owner or Super Admin: delete comment
router.delete(
  '/:commentId',
  protect,
  deleteComment
)

module.exports = router