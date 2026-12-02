const mongoose = require('mongoose')

const savedItemSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },

    itemType: {
      type: String,
      enum: ['event', 'post'],
      required: true
    },

    itemId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true
    }
  },
  {
    timestamps: true
  }
)

savedItemSchema.index(
  { studentId: 1, itemType: 1, itemId: 1 },
  { unique: true }
)

const SavedItem = mongoose.model('SavedItem', savedItemSchema)

module.exports = SavedItem