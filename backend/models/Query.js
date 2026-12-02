const mongoose = require('mongoose')

const querySchema = new mongoose.Schema(
  {
    clubId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Club',
      required: true
    },

    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },

    question: {
      type: String,
      required: true,
      trim: true
    },

    reply: {
      type: String,
      default: ''
    },

    status: {
      type: String,
      enum: ['pending', 'answered'],
      default: 'pending'
    },

    repliedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
)

const Query = mongoose.model('Query', querySchema)

module.exports = Query