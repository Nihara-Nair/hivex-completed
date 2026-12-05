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

test('registration approval: adds approved student to club.members once', async () => {
  let clubSaved = 0
  const club = { _id: 'c1', adminId: idObj('admin1'), members: [], save: async () => { clubSaved++ } }
  const regDoc = {
    _id: 'r1',
    eventId: { _id: 'e1', title: 'Auditions' },
    clubId: 'c1',
    studentId: idObj('s1'),
    status: 'pending',
    save: async () => {}
  }
  mock('Event', { findById: async () => ({ _id: 'e1', clubId: 'c1' }) })
  mock('Club', { findById: async () => club })
  mock('Notification', { create: async () => ({}) })
  mock('Registration', {
    findById: () => chain(regDoc)
  })
  delete require.cache[require.resolve('../controllers/registrationController')]
  const { updateRegistrationStatus } = require('../controllers/registrationController')

  const res = makeRes()
  await updateRegistrationStatus(
    { params: { registrationId: 'r1' }, body: { status: 'approved' }, user: user('admin1', 'club-admin') },
    res
  )
  assert.equal(res.code, 200)
  assert.equal(club.members.length, 1)
  assert.equal(club.members[0].toString(), 's1')
  assert.equal(clubSaved, 1)

  // Re-approving does not duplicate the member
  await updateRegistrationStatus(
    { params: { registrationId: 'r1' }, body: { status: 'approved' }, user: user('admin1', 'club-admin') },
    makeRes()
  )
  assert.equal(club.members.length, 1)
  assert.equal(clubSaved, 1)
})

// ---------- club join requests ----------
test('joinClub: creates pending request and notifies respective club admin without adding to members', async () => {
  let createdRequest = null
  const createdNotifications = []
  const club = { _id: 'c1', name: 'Folklok', adminId: idObj('admin1'), members: [] }

  mock('Club', { findById: async () => club })
  mock('User', {})
  mock('ClubJoinRequest', {
    findOne: async () => null,
    create: async (data) => {
      createdRequest = { _id: 'jr1', ...data }
      return createdRequest
    },
    findById: () => chain({ _id: 'jr1', status: 'pending' })
  })
  mock('Notification', {
    create: async (data) => {
      createdNotifications.push(data)
      return data
    }
  })

  delete require.cache[require.resolve('../controllers/clubController')]
  const { joinClub } = require('../controllers/clubController')

  const res = makeRes()
  await joinClub(
    {
      params: { clubId: 'c1' },
      body: {},
      user: { ...user('s1', 'student'), name: 'Aarav', rollNumber: 'CS101' }
    },
    res
  )

  assert.equal(res.code, 201)
  assert.equal(res.body.status, 'pending')
  assert.equal(club.members.length, 0)
  assert.equal(createdRequest.status, 'pending')
  assert.equal(createdNotifications.length, 1)
  assert.equal(createdNotifications[0].studentId.toString(), 'admin1')
  assert.equal(createdNotifications[0].type, 'membership')
  assert.match(createdNotifications[0].title, /Folklok/)
})

test('joinClub: rejects duplicate pending request and allows re-applying after rejection', async () => {
  const createdNotifications = []
  const club = { _id: 'c1', name: 'Folklok', adminId: idObj('admin1'), members: [] }
  const existingReq = {
    _id: 'jr1',
    clubId: 'c1',
    studentId: idObj('s1'),
    status: 'pending',
    save: async () => {}
  }

  mock('Club', { findById: async () => club })
  mock('User', {})
  mock('ClubJoinRequest', {
    findOne: async () => existingReq,
    findById: () => chain(existingReq)
  })
  mock('Notification', {
    create: async (data) => {
      createdNotifications.push(data)
      return data
    }
  })

  delete require.cache[require.resolve('../controllers/clubController')]
  const { joinClub } = require('../controllers/clubController')

  let res = makeRes()
  await joinClub(
    { params: { clubId: 'c1' }, body: {}, user: { ...user('s1', 'student'), name: 'Aarav' } },
    res
  )
  assert.equal(res.code, 400)
  assert.match(res.body.message, /pending/i)

  existingReq.status = 'rejected'
  res = makeRes()
  await joinClub(
    { params: { clubId: 'c1' }, body: {}, user: { ...user('s1', 'student'), name: 'Aarav' } },
    res
  )
  assert.equal(res.code, 201)
  assert.equal(existingReq.status, 'pending')
  assert.equal(createdNotifications.length, 1)
})

test('getClubJoinRequests: only respective club admin or super-admin allowed', async () => {
  const club = { _id: 'c1', name: 'Folklok', adminId: idObj('admin1') }
  mock('Club', { findById: async () => club })
  mock('User', {})
  mock('ClubJoinRequest', { find: () => chain([{ _id: 'jr1', status: 'pending' }]) })
  mock('Notification', {})

  delete require.cache[require.resolve('../controllers/clubController')]
  const { getClubJoinRequests } = require('../controllers/clubController')

  let res = makeRes()
  await getClubJoinRequests({ params: { clubId: 'c1' }, user: user('otherAdmin', 'club-admin') }, res)
  assert.equal(res.code, 403)

  res = makeRes()
  await getClubJoinRequests({ params: { clubId: 'c1' }, user: user('admin1', 'club-admin') }, res)
  assert.equal(res.code, 200)
  assert.equal(res.body.length, 1)
})

test('respondToJoinRequest: accepting notifies student and adds them to club.members', async () => {
  const createdNotifications = []
  let clubSaved = 0
  const club = {
    _id: 'c1',
    name: 'Folklok',
    adminId: idObj('admin1'),
    members: [],
    save: async () => { clubSaved++ },
    toObject() { return { _id: 'c1', name: 'Folklok', adminId: this.adminId, members: this.members } }
  }
  const joinReq = {
    _id: 'jr1',
    clubId: 'c1',
    studentId: idObj('s1'),
    status: 'pending',
    save: async () => {}
  }

  mock('Club', {
    findById: () => {
      const q = chain(club)
      q.then = (res, rej) => Promise.resolve(club).then(res, rej)
      return q
    }
  })
  mock('User', {})
  mock('ClubJoinRequest', {
    findById: (id) => {
      const q = chain(joinReq)
      q.then = (res, rej) => Promise.resolve(joinReq).then(res, rej)
      return q
    }
  })
  mock('Notification', {
    create: async (data) => {
      createdNotifications.push(data)
      return data
    },
    updateMany: async () => ({})
  })

  delete require.cache[require.resolve('../controllers/clubController')]
  const { respondToJoinRequest } = require('../controllers/clubController')

  // Wrong club admin is forbidden
  let res = makeRes()
  await respondToJoinRequest(
    { params: { requestId: 'jr1' }, body: { status: 'accepted' }, user: user('otherAdmin', 'club-admin') },
    res
  )
  assert.equal(res.code, 403)
  assert.equal(club.members.length, 0)

  // Respective club admin accepts
  res = makeRes()
  await respondToJoinRequest(
    { params: { requestId: 'jr1' }, body: { status: 'accepted' }, user: user('admin1', 'club-admin') },
    res
  )
  assert.equal(res.code, 200)
  assert.equal(joinReq.status, 'accepted')
  assert.equal(club.members.length, 1)
  assert.equal(club.members[0].toString(), 's1')
  assert.equal(clubSaved, 1)
  assert.equal(createdNotifications.length, 1)
  assert.equal(createdNotifications[0].studentId.toString(), 's1')
  assert.match(createdNotifications[0].title, /accepted/i)
  assert.match(createdNotifications[0].description, /accepted/i)

  // Cannot re-review already accepted request
  res = makeRes()
  await respondToJoinRequest(
    { params: { requestId: 'jr1' }, body: { status: 'rejected' }, user: user('admin1', 'club-admin') },
    res
  )
  assert.equal(res.code, 400)
})

test('respondToJoinRequest: rejecting notifies student and does not add to club.members', async () => {
  const createdNotifications = []
  let clubSaved = 0
  const club = {
    _id: 'c1',
    name: 'Folklok',
    adminId: idObj('admin1'),
    members: [],
    save: async () => { clubSaved++ },
    toObject() { return { _id: 'c1', name: 'Folklok', adminId: this.adminId, members: this.members } }
  }
  const joinReq = {
    _id: 'jr2',
    clubId: 'c1',
    studentId: idObj('s2'),
    status: 'pending',
    save: async () => {}
  }

  mock('Club', {
    findById: () => {
      const q = chain(club)
      q.then = (res, rej) => Promise.resolve(club).then(res, rej)
      return q
    }
  })
  mock('User', {})
  mock('ClubJoinRequest', {
    findById: () => {
      const q = chain(joinReq)
      q.then = (res, rej) => Promise.resolve(joinReq).then(res, rej)
      return q
    }
  })
  mock('Notification', {
    create: async (data) => {
      createdNotifications.push(data)
      return data
    },
    updateMany: async () => ({})
  })

  delete require.cache[require.resolve('../controllers/clubController')]
  const { respondToJoinRequest } = require('../controllers/clubController')

  const res = makeRes()
  await respondToJoinRequest(
    { params: { requestId: 'jr2' }, body: { status: 'rejected' }, user: user('admin1', 'club-admin') },
    res
  )
  assert.equal(res.code, 200)
  assert.equal(joinReq.status, 'rejected')
  assert.equal(club.members.length, 0)
  assert.equal(clubSaved, 0)
  assert.equal(createdNotifications.length, 1)
  assert.equal(createdNotifications[0].studentId.toString(), 's2')
  assert.match(createdNotifications[0].title, /rejected/i)
  assert.match(createdNotifications[0].description, /rejected/i)
})

// ---------- posts & volunteer registrations ----------
test('createPost: students are forbidden, club-admin posts for assigned club, super-admin can broadcast campus-wide', async () => {
  const createdPosts = []
  const createdNotifs = []
  const club1 = { _id: 'a'.repeat(24), name: 'Sathi', category: 'social', adminId: idObj('admin1'), members: [idObj('s1')] }
  const club2 = { _id: 'b'.repeat(24), name: 'Folklok', category: 'culture', adminId: idObj('admin2'), members: [] }

  mock('Post', {
    create: async (data) => {
      const doc = { _id: 'p1', ...data }
      createdPosts.push(doc)
      return doc
    },
    findById: () => chain({ _id: 'p1', ...createdPosts[createdPosts.length - 1] })
  })
  mock('Club', {
    findById: async (id) => (id === club1._id ? club1 : id === club2._id ? club2 : null),
    findOne: async ({ adminId }) => (adminId.toString() === 'admin1' ? club1 : null)
  })
  mock('User', {
    find: () => chain([{ _id: idObj('s1') }, { _id: idObj('admin1') }])
  })
  mock('Comment', {})
  mock('Registration', {})
  mock('Notification', {
    insertMany: async (items) => {
      createdNotifs.push(...items)
      return items
    }
  })

  delete require.cache[require.resolve('../controllers/postController')]
  const { createPost } = require('../controllers/postController')

  // Student rejected
  let res = makeRes()
  await createPost(
    { body: { content: 'Hello campus', type: 'general' }, user: user('s1', 'student') },
    res
  )
  assert.equal(res.code, 403)

  // Club admin cannot post for another club
  res = makeRes()
  await createPost(
    { body: { clubId: club2._id, content: 'Not mine', type: 'general' }, user: user('admin1', 'club-admin') },
    res
  )
  assert.equal(res.code, 403)

  // Club admin creates volunteer post for assigned club (even without explicit clubId)
  res = makeRes()
  await createPost(
    {
      body: { type: 'volunteer', title: 'Exam Scribe Drive', content: 'Need 10 scribes' },
      user: user('admin1', 'club-admin')
    },
    res
  )
  assert.equal(res.code, 201)
  assert.equal(createdPosts[0].clubId, club1._id)
  assert.equal(createdPosts[0].type, 'volunteer')
  assert.equal(createdPosts[0].registrationType, 'volunteer')
  assert.equal(createdPosts[0].actionText, 'Register as Volunteer')
  assert.equal(createdNotifs.length, 1)

  // Super admin creates campus-wide simple post with no clubId
  res = makeRes()
  await createPost(
    {
      body: { clubId: null, type: 'general', content: 'Campus closed tomorrow at 5 PM.' },
      user: user('sa1', 'super-admin')
    },
    res
  )
  assert.equal(res.code, 201)
  assert.equal(createdPosts[1].clubId, null)
  assert.equal(createdPosts[1].type, 'general')
  assert.equal(createdPosts[1].actionText, '')
})

test('registerForPost: supports volunteer post registration, enforces uniqueness and closed state, and allows approval', async () => {
  const createdRegs = []
  const createdNotifs = []
  const volunteerPost = {
    _id: 'p1',
    clubId: null,
    authorId: idObj('sa1'),
    type: 'volunteer',
    registrationType: 'volunteer',
    title: 'Annual Fest Volunteers',
    isClosed: false,
    capacity: 0
  }
  const simplePost = {
    _id: 'p2',
    clubId: null,
    authorId: idObj('sa1'),
    type: 'general',
    registrationType: '',
    title: 'Notice',
    isClosed: false
  }

  mock('Event', {})
  mock('Club', {})
  mock('Post', {
    findById: async (id) => (id === 'p1' ? volunteerPost : id === 'p2' ? simplePost : null)
  })
  mock('Notification', {
    create: async (data) => {
      createdNotifs.push(data)
      return data
    }
  })
  mock('Registration', {
    findOne: async ({ postId, studentId }) =>
      createdRegs.find((r) => r.postId === postId && r.studentId.toString() === studentId.toString()) || null,
    create: async (data) => {
      const doc = { _id: 'reg1', status: 'pending', ...data, save: async () => {} }
      createdRegs.push(doc)
      return doc
    },
    findById: (id) => {
      const found = createdRegs.find((r) => r._id === id)
      return chain(found ? { ...found, postId: { _id: 'p1', title: 'Annual Fest Volunteers' } } : null)
    }
  })

  delete require.cache[require.resolve('../controllers/registrationController')]
  const { registerForPost, updateRegistrationStatus } = require('../controllers/registrationController')

  const studentUser = {
    ...user('s1', 'student'),
    rollNumber: 'FC101',
    email: 's1@hivex.com',
    year: '2nd Year',
    division: 'A'
  }

  // Plain simple post rejects registration
  let res = makeRes()
  await registerForPost({ params: { postId: 'p2' }, body: {}, user: studentUser }, res)
  assert.equal(res.code, 400)

  // Volunteer post succeeds
  res = makeRes()
  await registerForPost(
    { params: { postId: 'p1' }, body: { phone: '9876543210', message: 'Happy to help' }, user: studentUser },
    res
  )
  assert.equal(res.code, 201)
  assert.equal(createdRegs[0].registrationType, 'volunteer')
  assert.equal(createdRegs[0].postId, 'p1')
  assert.equal(createdNotifs.length, 2) // student + super-admin author

  // Duplicate registration rejected
  res = makeRes()
  await registerForPost({ params: { postId: 'p1' }, body: {}, user: studentUser }, res)
  assert.equal(res.code, 400)

  // Closed volunteer post rejects registration
  volunteerPost.isClosed = true
  res = makeRes()
  await registerForPost(
    { params: { postId: 'p1' }, body: {}, user: { ...studentUser, _id: idObj('s2') } },
    res
  )
  assert.equal(res.code, 400)

  // Super admin can approve campus-wide volunteer registration
  res = makeRes()
  await updateRegistrationStatus(
    { params: { registrationId: 'reg1' }, body: { status: 'approved' }, user: user('sa1', 'super-admin') },
    res
  )
  assert.equal(res.code, 200)
})
