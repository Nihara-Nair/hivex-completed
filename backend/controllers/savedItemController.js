const sendError = require('../utils/sendError')
const SavedItem = require('../models/SavedItem')
const { isValidId } = require('../utils/validators')
const Event = require('../models/Event')
const Post = require('../models/Post')

// ==========================================
// Save an event or post
// ==========================================
const saveItem = async (req, res) => {
  try {
    const { itemType, itemId } = req.body

    if (!['event', 'post'].includes(itemType)) {
      return res.status(400).json({
        message: 'Invalid item type'
      })
    }

    if (!isValidId(itemId)) {
      return res.status(400).json({ message: 'A valid itemId is required' })
    }

    let item

    if (itemType === 'event') {
      item = await Event.findById(itemId)
    } else {
      item = await Post.findById(itemId)
    }

    if (!item) {
      return res.status(404).json({
        message: 'Item not found'
      })
    }

    const alreadySaved = await SavedItem.findOne({
      studentId: req.user._id,
      itemType,
      itemId
    })

    if (alreadySaved) {
      return res.status(400).json({
        message: 'Item already saved'
      })
    }

    const savedItem = await SavedItem.create({
      studentId: req.user._id,
      itemType,
      itemId
    })

    res.status(201).json({
      message: 'Item saved successfully',
      savedItem
    })
  } catch (error) {
    sendError(res, error, 'Failed to save item')
  }
}

// ==========================================
// Get logged-in student's saved items
// ==========================================
const getMySavedItems = async (req, res) => {
  try {
    const savedItems = await SavedItem.find({
      studentId: req.user._id
    }).sort({ createdAt: -1 })

    const result = []

    for (const saved of savedItems) {
      let item = null

      if (saved.itemType === 'event') {
        item = await Event.findById(saved.itemId)
          .populate('clubId', 'name username icon')
      }

      if (saved.itemType === 'post') {
        item = await Post.findById(saved.itemId)
          .populate('clubId', 'name username icon')
          .populate('authorId', 'name profileImage')
      }

      if (item) {
        result.push({
          _id: saved._id,
          itemType: saved.itemType,
          item: item,
          savedAt: saved.createdAt
        })
      }
    }

    res.json(result)
  } catch (error) {
    sendError(res, error, 'Failed to fetch saved items')
  }
}

// ==========================================
// Remove saved item
// ==========================================
const removeSavedItem = async (req, res) => {
  try {
    const { id } = req.params

    const savedItem = await SavedItem.findById(id)

    if (!savedItem) {
      return res.status(404).json({
        message: 'Saved item not found'
      })
    }

    if (
      savedItem.studentId.toString() !==
      req.user._id.toString()
    ) {
      return res.status(403).json({
        message: 'You are not authorized to remove this saved item'
      })
    }

    await savedItem.deleteOne()

    res.json({
      message: 'Item removed from saved items'
    })
  } catch (error) {
    sendError(res, error, 'Failed to remove saved item')
  }
}

module.exports = {
  saveItem,
  getMySavedItems,
  removeSavedItem
}