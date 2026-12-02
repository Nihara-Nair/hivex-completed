// Controller tests using mocked models (no database needed).
process.env.JWT_SECRET = 'test-secret-test-secret-test-secret'
process.env.NODE_ENV = 'test'

const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')

const model = (name) => path.resolve(__dirname, '..', 'models', `${name}.js`)
const mock = (name, impl) => {
  require.cache[model(name)] = { id: model(name), filename: model(name), loaded: true, exports: impl }
}
// Mongoose-style chainable query that resolves to `value`
const chain = (value) => {
  const q = {
    populate: () => q,
    sort: () => q,
    select: () => q,
    then: (res, rej) => Promise.resolve(value).then(res, rej)
  }
  return q
}
const makeRes = () => ({
  code: 200,
  body: null,
  headersSent: false,
  status(c) { this.code = c; return this },
  json(b) { this.body = b; return this }
})
const user = (id, role) => ({ _id: { toString: () => id }, role, name: `User ${id}` })
const idObj = (id) => ({ toString: () => id })

// ---------- comments ----------
test('comment delete: owner and super-admin allowed, others forbidden', async () => {
  let deleted = 0
  const doc = { userId: idObj('u1'), deleteOne: async () => { deleted++ } }
  mock('Comment', { findById: async () => doc })
  mock('Post', {})
  delete require.cache[require.resolve('../controllers/commentController')]
  const { deleteComment } = require('../controllers/commentController')

  let res = makeRes()
  await deleteComment({ params: { commentId: 'c' }, user: user('u2', 'student') }, res)
  assert.equal(res.code, 403)

  res = makeRes()
  await deleteComment({ params: { commentId: 'c' }, user: user('u1', 'student') }, res)
  assert.equal(res.code, 200)

  res = makeRes()
  await deleteComment({ params: { commentId: 'c' }, user: user('admin', 'super-admin') }, res)
  assert.equal(res.code, 200)
  assert.equal(deleted, 2)
})

// ---------- events ----------
test('event delete: assigned club admin allowed, other club admin forbidden', async () => {
  let deleted = false
  const event = { _id: 'e1', clubId: 'c1', deleteOne: async () => { deleted = true } }
  mock('Event', { findById: async () => event })
  mock('Club', { findById: async () => ({ adminId: idObj('admin1') }) })
  const noop = { deleteMany: async () => ({}) }
  mock('Notification', { ...noop, insertMany: async () => [] })
  mock('Registration', noop)
  mock('RSVP', noop)
  mock('SavedItem', noop)
  delete require.cache[require.resolve('../controllers/eventController')]
  const { deleteEvent } = require('../controllers/eventController')

  let res = makeRes()
  await deleteEvent({ params: { eventId: 'e1' }, user: user('other', 'club-admin') }, res)
  assert.equal(res.code, 403)
  assert.equal(deleted, false)

  res = makeRes()
  await deleteEvent({ params: { eventId: 'e1' }, user: user('admin1', 'club-admin') }, res)
  assert.equal(res.code, 200)
  assert.equal(deleted, true)
})

test('event create: rejects invalid clubId and non-admins', async () => {
  mock('Club', { findById: async () => ({ adminId: idObj('admin1'), members: [], name: 'C' }) })
  delete require.cache[require.resolve('../controllers/eventController')]
  const { createEvent } = require('../controllers/eventController')

  let res = makeRes()
  await createEvent({ body: { clubId: 'bad' }, user: user('admin1', 'club-admin') }, res)
  assert.equal(res.code, 400)

  res = makeRes()
  await createEvent({ body: { clubId: 'a'.repeat(24) }, user: user('student1', 'student') }, res)
  assert.equal(res.code, 403)
})

// ---------- lost & found chat ----------
test('lost & found: owner can reply to the person who messaged them', async () => {
  let created = null
  const item = { studentId: idObj('owner'), title: 'Blue bottle' }
  mock('LostFound', { findById: async () => item })
  mock('Notification', { create: async () => ({}) })
  mock('LostFoundMessage', {
    findOne: () => chain({ senderId: idObj('finder') }),
    create: async (data) => { created = data; return { _id: 'm1' } },
    findById: () => chain({ _id: 'm1' })
  })
  delete require.cache[require.resolve('../controllers/lostFoundMessageController')]
  const { sendMessage } = require('../controllers/lostFoundMessageController')

  const res = makeRes()
  await sendMessage(
    { params: { itemId: 'i1' }, body: { message: 'Yes, it is mine' }, user: user('owner', 'student') },
    res
  )
  assert.equal(res.code, 201)
  assert.equal(created.receiverId.toString(), 'finder')
  assert.equal(created.senderId.toString(), 'owner')
})

test('lost & found: owner cannot message before anyone wrote to them', async () => {
  mock('LostFoundMessage', { findOne: () => chain(null) })
  delete require.cache[require.resolve('../controllers/lostFoundMessageController')]
  const { sendMessage } = require('../controllers/lostFoundMessageController')

  const res = makeRes()
  await sendMessage(
    { params: { itemId: 'i1' }, body: { message: 'hello' }, user: user('owner', 'student') },
    res
  )
  assert.equal(res.code, 400)
})

test('lost & found: non-owner only sees their own conversation', async () => {
  let usedFilter = null
  mock('LostFound', { findById: async () => ({ studentId: idObj('owner') }) })
  mock('LostFoundMessage', {
    find: (f) => { usedFilter = f; return chain([]) }
  })
  delete require.cache[require.resolve('../controllers/lostFoundMessageController')]
  const { getItemMessages } = require('../controllers/lostFoundMessageController')

  const res = makeRes()
  await getItemMessages({ params: { itemId: 'i1' }, user: user('finder', 'student') }, res)
  assert.equal(res.code, 200)
  assert.ok(usedFilter.$or, 'non-owner query must be scoped to their own messages')
})

// ---------- clubs: privacy + admin assignment ----------
test('clubs: public view hides member details, admin view shows them', async () => {
  const memberDoc = { _id: 'm1', name: 'Member', email: 'm@x.com' }
  const makeClub = () => ({
    adminId: { _id: idObj('admin1') },
    members: [memberDoc],
    toObject() { return { name: 'C', members: this.members } }
  })
  mock('Club', { find: () => chain([makeClub()]) })
  mock('User', {})
  delete require.cache[require.resolve('../controllers/clubController')]
  const { getClubs } = require('../controllers/clubController')

  let res = makeRes()
  await getClubs({ user: null }, res)
  assert.deepEqual(res.body[0].members, ['m1'])
  assert.equal(res.body[0].memberCount, 1)

  res = makeRes()
  await getClubs({ user: user('admin1', 'club-admin') }, res)
  assert.equal(res.body[0].members[0].email, 'm@x.com')
})

test('clubs: an admin cannot be assigned to two clubs', async () => {
  const club = { _id: 'c1', name: 'One', save: async () => {} }
  mock('Club', {
    findById: async () => club,
    findOne: async () => ({ name: 'Other Club' })
  })
  mock('User', { findById: async () => ({ _id: 'u1', role: 'club-admin', save: async () => {} }) })
  delete require.cache[require.resolve('../controllers/clubController')]
  const { assignClubAdmin } = require('../controllers/clubController')

  const res = makeRes()
  await assignClubAdmin({ params: { clubId: 'c1' }, body: { adminId: 'a'.repeat(24) } }, res)
  assert.equal(res.code, 400)
  assert.match(res.body.message, /already manages/)
})

// ---------- registration capacity ----------
test('registration: full events reject new sign-ups', async () => {
  mock('Event', { findById: async () => ({ _id: 'e1', registrationRequired: true, capacity: 2, clubId: 'c1', title: 'T' }) })
  mock('Registration', { countDocuments: async () => 2, findOne: async () => null })
  mock('Club', {})
  mock('Notification', {})
  delete require.cache[require.resolve('../controllers/registrationController')]
  const { registerForEvent } = require('../controllers/registrationController')

  const res = makeRes()
  await registerForEvent({ params: { eventId: 'e1' }, user: user('s1', 'student') }, res)
  assert.equal(res.code, 400)
  assert.match(res.body.message, /full/i)
})
