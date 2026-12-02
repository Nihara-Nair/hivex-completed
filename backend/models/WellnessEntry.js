const mongoose = require('mongoose')

const wellnessEntrySchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },

    date: {
      type: String,
      required: true
    },

    mood: {
      type: String,
      required: true,
      enum: [
        'excellent',
        'good',
        'okay',
        'low',
        'stressed',
        'sad',
        'angry'
      ]
    },

    reflection: {
      type: String,
      default: '',
      trim: true
    },

    journal: {
      type: String,
      default: '',
      trim: true
    },

    supportiveResponse: {
      type: String,
      default: ''
    }
  },
  {
    timestamps: true
  }
)

wellnessEntrySchema.index(
  { studentId: 1, date: 1 },
  { unique: true }
)

const WellnessEntry = mongoose.model(
  'WellnessEntry',
  wellnessEntrySchema
)

module.exports = WellnessEntry