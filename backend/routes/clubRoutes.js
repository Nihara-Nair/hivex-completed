const express = require('express')

const {
  getClubs,
  getClubById,
  createClub,
  assignClubAdmin,
  removeClubAdmin,
  joinClub,
  leaveClub,
  getMyClubs,
  getMyJoinRequests,
  getClubJoinRequests,
  respondToJoinRequest,
  removeClubMember,
  updateClub,
  deleteClub
} = require('../controllers/clubController')

const protect = require('../middleware/authMiddleware')
const authorizeRoles = require('../middleware/roleMiddleware')

const applyIdValidation = require('../middleware/validateObjectId')

const router = express.Router()
applyIdValidation(router)

// Get all clubs
router.get('/', protect.optional, getClubs)

// Get clubs joined by logged-in student
router.get('/my', protect, getMyClubs)

// Student: get own club join requests
router.get('/join-requests/my', protect, getMyJoinRequests)

// Club Admin / Super Admin: accept or reject a join request
router.put(
  '/join-requests/:requestId',
  protect,
  authorizeRoles('club-admin', 'super-admin'),
  respondToJoinRequest
)

// Club Admin / Super Admin: list join requests for a club
router.get(
  '/:clubId/join-requests',
  protect,
  authorizeRoles('club-admin', 'super-admin'),
  getClubJoinRequests
)

// Student: request to join a club
router.post(
  '/:clubId/join',
  protect,
  authorizeRoles('student'),
  joinClub
)

// Student: leave a club
router.delete(
  '/:clubId/leave',
  protect,
  authorizeRoles('student'),
  leaveClub
)

// Club Admin / Super Admin: remove a member from a club
router.delete(
  '/:clubId/members/:userId',
  protect,
  authorizeRoles('club-admin', 'super-admin'),
  removeClubMember
)

// Super Admin: assign club admin
router.post(
  '/:clubId/assign-admin',
  protect,
  authorizeRoles('super-admin'),
  assignClubAdmin
)
// Super Admin: remove club admin
router.delete(
  '/:clubId/remove-admin',
  protect,
  authorizeRoles('super-admin'),
  removeClubAdmin
)
// Get single club
router.get('/:id', protect.optional, getClubById)

// Super Admin: create club
router.post(
  '/',
  protect,
  authorizeRoles('super-admin'),
  createClub
)

// Super Admin: update club
router.put('/:id', protect, authorizeRoles('super-admin'), updateClub)

// Super Admin: delete club (and its posts, events, queries)
router.delete('/:id', protect, authorizeRoles('super-admin'), deleteClub)

module.exports = router