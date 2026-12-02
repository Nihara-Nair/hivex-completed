const express = require('express')

const {
  saveItem,
  getMySavedItems,
  removeSavedItem
} = require('../controllers/savedItemController')

const protect = require('../middleware/authMiddleware')

const applyIdValidation = require('../middleware/validateObjectId')

const router = express.Router()
applyIdValidation(router)

router.post('/', protect, saveItem)

router.get('/my', protect, getMySavedItems)

router.delete('/:id', protect, removeSavedItem)

module.exports = router