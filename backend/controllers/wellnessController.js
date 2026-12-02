const sendError = require('../utils/sendError')
const WellnessEntry = require('../models/WellnessEntry')

// Create or update today's wellness entry
const createOrUpdateEntry = async (req, res) => {
  try {
    const {
      date,
      mood,
      reflection,
      journal
    } = req.body

    if (!date || !mood) {
      return res.status(400).json({
        message: 'Date and mood are required'
      })
    }

    const supportiveResponse =
      getSupportiveResponse(mood)

    let entry = await WellnessEntry.findOne({
      studentId: req.user._id,
      date
    })

    if (entry) {
      entry.mood = mood
      entry.reflection = reflection || ''
      entry.journal = journal || ''
      entry.supportiveResponse = supportiveResponse

      await entry.save()

      return res.json({
        message: 'Wellness entry updated successfully',
        entry
      })
    }

    entry = await WellnessEntry.create({
      studentId: req.user._id,
      date,
      mood,
      reflection: reflection || '',
      journal: journal || '',
      supportiveResponse
    })

    res.status(201).json({
      message: 'Wellness entry created successfully',
      entry
    })
  } catch (error) {
    sendError(res, error, 'Failed to save wellness entry')
  }
}


// Get logged-in student's wellness entries
const getMyEntries = async (req, res) => {
  try {
    const entries = await WellnessEntry.find({
      studentId: req.user._id
    }).sort({ date: -1 })

    res.json(entries)
  } catch (error) {
    sendError(res, error, 'Failed to fetch wellness entries')
  }
}


// Get one entry by date
const getEntryByDate = async (req, res) => {
  try {
    const entry = await WellnessEntry.findOne({
      studentId: req.user._id,
      date: req.params.date
    })

    if (!entry) {
      return res.status(404).json({
        message: 'No wellness entry found for this date'
      })
    }

    res.json(entry)
  } catch (error) {
    sendError(res, error, 'Failed to fetch wellness entry')
  }
}


// Generate a simple supportive response
const getSupportiveResponse = (mood) => {
  const responses = {
    excellent:
      'That sounds wonderful! Keep enjoying the positive energy. 🌸',

    good:
      'Glad to hear you are having a good day. Keep going! 🌷',

    okay:
      'It is completely okay to have an ordinary day. Be kind to yourself. 🌱',

    low:
      'It sounds like today may have been difficult. Take things one step at a time. 💛',

    stressed:
      'You seem to be feeling stressed. Consider taking a small break and giving yourself some breathing space. 🌿',

    sad:
      'It is okay to acknowledge difficult feelings. Take things gently and consider reaching out to someone you trust. 💛',

    angry:
      'Strong emotions can be difficult to handle. Give yourself some space before reacting and take a few slow breaths. 🌿'
  }

  return responses[mood] || 'Take care of yourself today. 🌸'
}


module.exports = {
  createOrUpdateEntry,
  getMyEntries,
  getEntryByDate
}