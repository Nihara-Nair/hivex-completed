const mongoose = require('mongoose')

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI)

    // Keep partial unique indexes aligned if the collection previously had a strict eventId index
    const Registration = require('../models/Registration')
    await Registration.syncIndexes().catch(() => {})

    console.log('MongoDB connected successfully ✅')
  } catch (error) {
    console.error('MongoDB connection failed ❌')
    console.error(error.message)

    process.exit(1)
  }
}

module.exports = connectDB