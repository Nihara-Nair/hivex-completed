const mongoose = require('mongoose')

const postSchema = new mongoose.Schema(
  {
    clubId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Club',
      required: true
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

    title: {
      type: String,
      required: true,
      trim: true
    },

    content: {
      type: String,
      required: true
    },

    image: {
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