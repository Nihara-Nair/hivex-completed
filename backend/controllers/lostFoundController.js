const sendError = require('../utils/sendError')
const LostFound = require('../models/LostFound')
const { escapeRegex } = require('../utils/validators')
const { applyPage } = require('../utils/pagination')

// ==========================================
// Get all lost & found items
// ==========================================
// Poster email is only shown to logged-in users
const posterFields = (req) => (req.user ? 'name email profileImage' : 'name profileImage')

const getLostFoundItems = async (req, res) => {
  try {
    const {
      type,
      category,
      location,
      status,
      search
    } = req.query

    const filter = {}

    // Filter by lost/found
    if (type) {
      filter.type = type
    }

    // Filter by category
    if (category) {
      filter.category = {
        $regex: escapeRegex(category),
        $options: 'i'
      }
    }

    // Filter by location
    if (location) {
      filter.location = {
        $regex: escapeRegex(location),
        $options: 'i'
      }
    }

    // Filter by status
    if (status) {
      filter.status = status
    }

    // Search in title or description
    if (search) {
      filter.$or = [
        {
          title: {
            $regex: escapeRegex(search),
            $options: 'i'
          }
        },
        {
          description: {
            $regex: escapeRegex(search),
            $options: 'i'
          }
        }
      ]
    }

    const items = await applyPage(
      req,
      LostFound.find(filter)
        .populate('studentId', posterFields(req))
        .sort({ createdAt: -1 })
    )

    res.json(items)
  } catch (error) {
    sendError(res, error, 'Failed to fetch lost and found items')
  }
}

// ==========================================
// Get single lost & found item
// ==========================================
const getLostFoundItem = async (req, res) => {
  try {
    const item = await LostFound.findById(req.params.id)
      .populate('studentId', posterFields(req))

    if (!item) {
      return res.status(404).json({
        message: 'Lost and found item not found'
      })
    }

    res.json(item)
  } catch (error) {
    sendError(res, error, 'Failed to fetch item')
  }
}

// ==========================================
// Create lost & found item
// ==========================================
const createLostFoundItem = async (req, res) => {
  try {
    const {
      type,
      title,
      description,
      category,
      location,
      date,
      image
    } = req.body

    const item = await LostFound.create({
      studentId: req.user._id,
      type,
      title,
      description,
      category,
      location,
      date,
      image
    })

    const populatedItem = await LostFound.findById(item._id)
      .populate('studentId', posterFields(req))

    res.status(201).json({
      message: 'Lost and found item created successfully',
      item: populatedItem
    })
  } catch (error) {
    sendError(res, error, 'Failed to create lost and found item')
  }
}

// ==========================================
// Mark item as returned
// ==========================================
const markAsReturned = async (req, res) => {
  try {
    const item = await LostFound.findById(req.params.id)

    if (!item) {
      return res.status(404).json({
        message: 'Lost and found item not found'
      })
    }

    // Only the person who posted it can mark it returned
    if (
      item.studentId.toString() !== req.user._id.toString() &&
      req.user.role !== 'super-admin'
    ) {
      return res.status(403).json({
        message: 'You are not authorized to update this item'
      })
    }

    item.status = 'returned'

    await item.save()

    res.json({
      message: 'Item marked as returned successfully',
      item
    })
  } catch (error) {
    sendError(res, error, 'Failed to update item')
  }
}

// ==========================================
// Super Admin: delete lost & found item
// ==========================================
const deleteLostFoundItem = async (req, res) => {
  try {
    const item = await LostFound.findById(req.params.id)

    if (!item) {
      return res.status(404).json({
        message: 'Lost and found item not found'
      })
    }

    // Delete messages related to this item
    if (
      item.studentId.toString() !== req.user._id.toString() &&
      req.user.role !== 'super-admin'
    ) {
      return res.status(403).json({
        message: 'You are not authorized to delete this item'
      })
    }

    const LostFoundMessage = require('../models/LostFoundMessage')

    await LostFoundMessage.deleteMany({
      itemId: item._id
    })

    // Delete the lost & found item
    await item.deleteOne()

    res.json({
      message: 'Lost and found item deleted successfully'
    })
  } catch (error) {
    sendError(res, error, 'Failed to delete lost and found item')
  }
}

module.exports = {
  getLostFoundItems,
  getLostFoundItem,
  createLostFoundItem,
  markAsReturned,
  deleteLostFoundItem
}