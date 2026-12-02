const mongoose = require('mongoose')

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },

    password: {
      type: String,
      required: true
    },

    rollNumber: {
      type: String,
      required: true,
      trim: true
    },

    course: {
      type: String,
      required: true,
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

    graduationYear: {
      type: String
    },

    profileImage: {
      type: String,
      default: ''
    },

    bio: {
      type: String,
      default: ''
    },

    resetPasswordToken: {
      type: String,
      select: false
    },

    resetPasswordExpires: {
      type: Date,
      select: false
    },

    role: {
      type: String,
      enum: ['student', 'club-admin', 'super-admin'],
      default: 'student'
    }
  },
  {
    timestamps: true
  }
)

const User = mongoose.model('User', userSchema)

module.exports = User