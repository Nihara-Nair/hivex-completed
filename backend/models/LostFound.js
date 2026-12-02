const mongoose = require('mongoose')

const lostFoundSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },

    type: {
      type: String,
      enum: ['lost', 'found'],
      required: true
    },

    title: {
      type: String,
      required: true,
      trim: true
    },

    description: {
      type: String,
      required: true,
      trim: true
    },

    category: {
      type: String,
      required: true,
      trim: true
    },

    location: {
      type: String,
      required: true,
      trim: true
    },

    date: {
      type: String,
      required: true
    },

    image: {
      type: String,
      default: ''
    },

    status: {
      type: String,
      enum: ['active', 'returned'],
      default: 'active'
    }
  },
  {
    timestamps: true
  }
)

const LostFound = mongoose.model('LostFound', lostFoundSchema)

module.exports = LostFound