/*
 * Seeds the database so the app works on first run.
 *
 *   npm run seed                 -> clubs + a super admin
 *   npm run seed -- --demo       -> also one club admin per club + a demo student
 *
 * Super admin credentials come from SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD
 * (required when NODE_ENV=production). Safe to run repeatedly: it never
 * duplicates clubs and never overwrites an existing user's password.
 */
require('dotenv').config()
const bcrypt = require('bcryptjs')
const mongoose = require('mongoose')

const User = require('../models/User')
const Club = require('../models/Club')
const clubsData = require('../data/clubsSeed.json')

const isProd = process.env.NODE_ENV === 'production'
const withDemo = process.argv.includes('--demo')

const adminEmail = (process.env.SEED_ADMIN_EMAIL || (isProd ? '' : 'admin@hivex.com')).toLowerCase()
const adminPassword = process.env.SEED_ADMIN_PASSWORD || (isProd ? '' : 'HiveX@123')

const ensureUser = async ({ name, email, password, role, extra = {} }) => {
  let user = await User.findOne({ email })
  if (user) {
    if (user.role !== role && role === 'super-admin') {
      user.role = role
      await user.save()
      console.log(`  ↑ promoted ${email} to ${role}`)
    } else {
      console.log(`  • ${email} already exists (${user.role})`)
    }
    return user
  }
  user = await User.create({
    name,
    email,
    password: await bcrypt.hash(password, 10),
    role,
    rollNumber: extra.rollNumber || 'N/A',
    course: extra.course || 'M.Sc. Computer Science',
    year: extra.year || '1',
    division: extra.division || 'A',
    graduationYear: extra.graduationYear || '2027'
  })
  console.log(`  + created ${role}: ${email}`)
  return user
}

const run = async () => {
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI is not set')
  if (!adminEmail || !adminPassword) {
    throw new Error('Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD to seed a super admin in production')
  }

  await mongoose.connect(process.env.MONGO_URI)
  console.log('Connected to MongoDB')

  console.log('\nClubs')
  for (const c of clubsData) {
    const existing = await Club.findOne({ $or: [{ username: c.username }, { name: c.name }] })
    if (existing) {
      console.log(`  • ${c.name} already exists`)
      continue
    }
    await Club.create(c)
    console.log(`  + created ${c.name}`)
  }

  console.log('\nUsers')
  await ensureUser({
    name: 'HiveX Super Admin',
    email: adminEmail,
    password: adminPassword,
    role: 'super-admin'
  })

  if (withDemo && !isProd) {
    const clubs = await Club.find()
    for (const club of clubs) {
      const admin = await ensureUser({
        name: `${club.name} Admin`,
        email: `${club.username}.admin@hivex.com`,
        password: 'HiveX@123',
        role: 'club-admin'
      })
      if (!club.adminId) {
        club.adminId = admin._id
        await club.save()
        console.log(`  ↳ ${admin.email} now manages ${club.name}`)
      }
    }
    await ensureUser({
      name: 'Demo Student',
      email: 'student@hivex.com',
      password: 'HiveX@123',
      role: 'student',
      extra: { rollNumber: 'CS001' }
    })
  }

  console.log('\nDone ✅')
  if (!isProd) {
    console.log(`Super admin login: ${adminEmail} / ${adminPassword}  (development defaults – change in production)`)
  }
  await mongoose.disconnect()
}

run().catch(async (err) => {
  console.error('Seed failed ❌', err.message)
  await mongoose.disconnect().catch(() => {})
  process.exit(1)
})
