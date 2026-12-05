const mongoose = require('mongoose')

const registrationSchema = new mongoose.Schema(
  {
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      default: undefined
    },

    postId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Post',
      default: undefined
    },

    clubId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Club',
      default: null
    },

    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },

    registrationType: {
      type: String,
      enum: ['single', 'team', 'ticket', 'volunteer'],
      default: 'single'
    },

    name: {
      type: String,
      required: true,
      trim: true
    },

    rollNumber: {
      type: String,
      required: true,
      trim: true
    },

    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true
    },

    year: {
      type: String,
      required: true
    },

    division: {
      type: String,
      required: true
    },

    className: {
      type: String,
      default: '',
      trim: true
    },

    phone: {
      type: String,
      default: '',
      trim: true
    },

    teamName: {
      type: String,
      default: '',
      trim: true
    },

    teamMembers: {
      type: Array,
      default: []
    },

    ticketCount: {
      type: Number,
      default: 1,
      min: 1
    },

    passCategory: {
      type: String,
      default: ''
    },

    message: {
      type: String,
      default: ''
    },

    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending'
    }
  },
  {
    timestamps: true
  }
)

registrationSchema.index(
  { eventId: 1, studentId: 1 },
  { unique: true, partialFilterExpression: { eventId: { $type: 'objectId' } } }
)
registrationSchema.index(
  { postId: 1, studentId: 1 },
  { unique: true, partialFilterExpression: { postId: { $type: 'objectId' } } }
)

const Registration = mongoose.model('Registration', registrationSchema)

module.exports = Registration