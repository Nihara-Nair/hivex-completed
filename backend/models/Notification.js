const mongoose = require('mongoose')

const notificationSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },

    clubId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Club',
      default: null
    },

    type: {
      type: String,
      enum: [
        'announcement',
        'event',
        'registration',
        'query',
        'lost-found',
        'membership',
        'general'
      ],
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

    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      default: null
    },

    queryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Query',
      default: null
    },

    joinRequestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ClubJoinRequest',
      default: null
    },

    isRead: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true
  }
)

const Notification = mongoose.model(
  'Notification',
  notificationSchema
)

module.exports = Notification