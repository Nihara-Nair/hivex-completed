const LostFoundMessage = require('../models/LostFoundMessage')
const LostFound = require('../models/LostFound')
const Notification = require('../models/Notification')
const sendError = require('../utils/sendError')
const { isValidId } = require('../utils/validators')

// ==========================================
// Send a message about an item.
// - Anyone but the owner writes to the owner.
// - The owner replies to a specific person via `receiverId`
//   (defaults to the most recent person who wrote to them).
// ==========================================
const sendMessage = async (req, res) => {
  try {
    const { itemId } = req.params
    const { message, receiverId: requestedReceiver } = req.body

    if (!message || !message.trim()) {
      return res.status(400).json({ message: 'Message cannot be empty' })
    }

    const item = await LostFound.findById(itemId)
    if (!item) {
      return res.status(404).json({ message: 'Lost and found item not found' })
    }

    const isOwner = item.studentId.toString() === req.user._id.toString()
    let receiverId = item.studentId

    if (isOwner) {
      if (requestedReceiver !== undefined && !isValidId(String(requestedReceiver))) {
        return res.status(400).json({ message: 'Invalid receiverId' })
      }

      const lastIncoming = await LostFoundMessage.findOne({
        itemId,
        receiverId: req.user._id,
        ...(requestedReceiver ? { senderId: requestedReceiver } : {})
      }).sort({ createdAt: -1 })

      if (!lastIncoming) {
        return res.status(400).json({
          message: 'Nobody has messaged you about this item yet'
        })
      }
      receiverId = lastIncoming.senderId
    }

    const newMessage = await LostFoundMessage.create({
      itemId,
      senderId: req.user._id,
      receiverId,
      message: message.trim()
    })

    await Notification.create({
      studentId: receiverId,
      type: 'lost-found',
      title: 'New Lost & Found message',
      description: `${req.user.name} sent you a message about "${item.title}".`,
      isRead: false
    })

    const populatedMessage = await LostFoundMessage.findById(newMessage._id)
      .populate('senderId', 'name profileImage')
      .populate('receiverId', 'name profileImage')
      .populate('itemId', 'title type status')

    res.status(201).json({
      message: 'Message sent successfully',
      data: populatedMessage
    })
  } catch (error) {
    sendError(res, error, 'Failed to send message')
  }
}

// ==========================================
// Messages for an item.
// - Owner sees every conversation about their item.
// - Anyone else only sees their own conversation with the owner.
// ==========================================
const getItemMessages = async (req, res) => {
  try {
    const { itemId } = req.params

    const item = await LostFound.findById(itemId)
    if (!item) {
      return res.status(404).json({ message: 'Lost and found item not found' })
    }

    const isOwner = item.studentId.toString() === req.user._id.toString()

    const filter = isOwner
      ? { itemId }
      : {
          itemId,
          $or: [{ senderId: req.user._id }, { receiverId: req.user._id }]
        }

    const messages = await LostFoundMessage.find(filter)
      .populate('senderId', 'name profileImage')
      .populate('receiverId', 'name profileImage')
      .sort({ createdAt: 1 })

    res.json(messages)
  } catch (error) {
    sendError(res, error, 'Failed to fetch messages')
  }
}

module.exports = {
  sendMessage,
  getItemMessages
}
