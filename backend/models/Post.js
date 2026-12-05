const mongoose = require('mongoose')

const postSchema = new mongoose.Schema(
  {
    clubId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Club',
      default: null
    },

    authorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },

    type: {
      type: String,
      enum: ['announcement', 'volunteer', 'event', 'general'],
      default: 'general'
    },

    category: {
      type: String,
      default: ''
    },

    title: {
      type: String,
      default: '',
      trim: true
    },

    content: {
      type: String,
      required: true,
      trim: true
    },

    image: {
      type: String,
      default: ''
    },

    video: {
      type: String,
      default: ''
    },

    registrationType: {
      type: String,
      default: ''
    },

    actionText: {
      type: String,
      default: ''
    },

    actionUrl: {
      type: String,
      default: ''
    },

    eventDate: {
      type: String,
      default: ''
    },

    eventTime: {
      type: String,
      default: ''
    },

    eventLocation: {
      type: String,
      default: ''
    },

    capacity: {
      type: Number,
      default: 0,
      min: 0
    },

    isClosed: {
      type: Boolean,
      default: false
    },

    likes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      }
    ]
  },
  {
    timestamps: true
  }
)

const Post = mongoose.model('Post', postSchema)

module.exports = Post