const express = require('express')

const {
  createQuery,
  getMyQueries,
  getClubQueries,
  replyToQuery
} = require('../controllers/queryController')

const protect = require('../middleware/authMiddleware')

const applyIdValidation = require('../middleware/validateObjectId')

const router = express.Router()
applyIdValidation(router)

// Student: ask a club
router.post('/club/:clubId', protect, createQuery)

// Student: view own questions
router.get('/my', protect, getMyQueries)

// Club Admin / Super Admin: view club questions
router.get('/club/:clubId', protect, getClubQueries)

// Club Admin / Super Admin: reply
router.put('/:queryId/reply', protect, replyToQuery)

module.exports = router