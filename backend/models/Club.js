const mongoose = require('mongoose')

const clubSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },

    username: {
      type: String,
      unique: true,
      trim: true
    },

    description: {
      type: String,
      default: ''
    },

    icon: {
      type: String,
      default: ''
    },

    category: {
      type: String,
      default: ''
    },

    adminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },

    members: [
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

const Club = mongoose.model('Club', clubSchema)

module.exports = Club