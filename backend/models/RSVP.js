const mongoose = require('mongoose')

const rsvpSchema = new mongoose.Schema(
  {
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true
    },

    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },

    status: {
      type: String,
      enum: ['going', 'interested', 'not-going'],
      required: true
    }
  },
  {
    timestamps: true
  }
)

// One RSVP per student per event
rsvpSchema.index(
  { eventId: 1, studentId: 1 },
  { unique: true }
)

const RSVP = mongoose.model('RSVP', rsvpSchema)

module.exports = RSVP