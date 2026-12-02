const mongoose = require('mongoose')

const lostFoundMessageSchema = new mongoose.Schema(
  {
    itemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'LostFound',
      required: true
    },

    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },

    receiverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },

    message: {
      type: String,
      required: true,
      trim: true
    }
  },
  {
    timestamps: true
  }
)

const LostFoundMessage = mongoose.model(
  'LostFoundMessage',
  lostFoundMessageSchema
)

module.exports = LostFoundMessage