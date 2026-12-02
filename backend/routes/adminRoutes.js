const express = require('express')

const {
  getAllUsers,
  getClubsWithAdmins,
  getDashboardStats,
   updateUserRole,
  deleteUser
} = require('../controllers/adminController')

const protect = require('../middleware/authMiddleware')
const authorizeRoles = require('../middleware/roleMiddleware')

const applyIdValidation = require('../middleware/validateObjectId')

const router = express.Router()
applyIdValidation(router)

// Super Admin: get all users
router.get(
  '/users',
  protect,
  authorizeRoles('super-admin'),
  getAllUsers
)

// Super Admin: get clubs with assigned admins
router.get(
  '/clubs',
  protect,
  authorizeRoles('super-admin'),
  getClubsWithAdmins
)

// Super Admin: dashboard statistics
router.get(
  '/dashboard',
  protect,
  authorizeRoles('super-admin'),
  getDashboardStats
)
// Super Admin: change user role
router.put(
  '/users/:userId/role',
  protect,
  authorizeRoles('super-admin'),
  updateUserRole
)
// Super Admin: delete a user and their data
router.delete('/users/:userId', protect, authorizeRoles('super-admin'), deleteUser)

module.exports = router