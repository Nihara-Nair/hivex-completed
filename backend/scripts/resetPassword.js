/*
 * Reset any user's password.
 *   node scripts/resetPassword.js user@example.com NewPassword123
 */
require('dotenv').config()
const bcrypt = require('bcryptjs')
const mongoose = require('mongoose')
const User = require('../models/User')

const [email, password] = process.argv.slice(2)

const run = async () => {
  if (!email || !password || password.length < 6) {
    console.error('Usage: node scripts/resetPassword.js <email> <newPassword (min 6 chars)>')
    process.exit(1)
  }
  await mongoose.connect(process.env.MONGO_URI)
  const result = await User.updateOne(
    { email: email.toLowerCase().trim() },
    { $set: { password: await bcrypt.hash(password, 10) } }
  )
  console.log(result.matchedCount ? `✅ Password reset for ${email}` : `No user found with email ${email}`)
  await mongoose.disconnect()
}

run().catch((e) => {
  console.error(e.message)
  process.exit(1)
})
