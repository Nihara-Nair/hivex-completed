const mongoose = require('mongoose')

const clubJoinRequestSchema = new mongoose.Schema(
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

    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected'],
      default: 'pending'
    },

    message: {
      type: String,
      default: '',
      trim: true
    },

    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },

    reviewedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
)

clubJoinRequestSchema.index({ clubId: 1, studentId: 1 }, { unique: true })

const ClubJoinRequest = mongoose.model('ClubJoinRequest', clubJoinRequestSchema)

module.exports = ClubJoinRequest
