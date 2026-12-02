/*
 * Change a user's role from the command line.
 *   node scripts/makeAdmin.js user@example.com super-admin
 *   node scripts/makeAdmin.js user@example.com club-admin
 *   node scripts/makeAdmin.js user@example.com student
 */
require('dotenv').config()
const mongoose = require('mongoose')
const User = require('../models/User')
const Club = require('../models/Club')

const [email, role = 'super-admin'] = process.argv.slice(2)
const ROLES = ['student', 'club-admin', 'super-admin']

const run = async () => {
  if (!email || !ROLES.includes(role)) {
    console.error('Usage: node scripts/makeAdmin.js <email> [student|club-admin|super-admin]')
    process.exit(1)
  }
  await mongoose.connect(process.env.MONGO_URI)
  const user = await User.findOne({ email: email.toLowerCase().trim() })
  if (!user) {
    console.error(`No user found with email ${email}`)
    process.exit(1)
  }
  if (user.role === 'club-admin' && role !== 'club-admin') {
    await Club.updateMany({ adminId: user._id }, { $set: { adminId: null } })
  }
  user.role = role
  await user.save()
  console.log(`✅ ${user.email} is now ${role}`)
  await mongoose.disconnect()
}

run().catch((e) => {
  console.error(e.message)
  process.exit(1)
})
