// HTTP-level tests that do not need a database.
process.env.JWT_SECRET = 'test-secret-test-secret-test-secret'
process.env.NODE_ENV = 'test'

const test = require('node:test')
const assert = require('node:assert/strict')
const jwt = require('jsonwebtoken')

const app = require('../app')
const createRateLimiter = require('../middleware/rateLimiter')

let server
let base

test.before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      base = `http://127.0.0.1:${server.address().port}`
      resolve()
    })
  })
})

test.after(() => new Promise((resolve) => server.close(resolve)))

const call = async (path, options = {}) => {
  const res = await fetch(base + path, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  })
  let body = null
  try {
    body = await res.json()
  } catch {
    body = null
  }
  return { status: res.status, body, headers: res.headers }
}

test('root and health endpoints respond', async () => {
  assert.equal((await call('/')).status, 200)
  const health = await call('/api/health')
  assert.equal(health.status, 200)
  assert.equal(health.body.status, 'ok')
})

test('unknown routes return JSON 404', async () => {
  const r = await call('/api/does-not-exist')
  assert.equal(r.status, 404)
  assert.match(r.body.message, /not found/i)
})

test('security headers are set and x-powered-by is hidden', async () => {
  const r = await call('/')
  assert.equal(r.headers.get('x-content-type-options'), 'nosniff')
  assert.equal(r.headers.get('x-powered-by'), null)
})

test('malformed ObjectIds return 400 instead of 500', async () => {
  for (const [method, path] of [
    ['GET', '/api/clubs/not-an-id'],
    ['GET', '/api/clubs/bad-id/join-requests'],
    ['PUT', '/api/clubs/join-requests/bad-id'],
    ['GET', '/api/posts/club/123'],
    ['PATCH', '/api/posts/bad-id/toggle-close'],
    ['GET', '/api/registrations/post/bad-id'],
    ['GET', '/api/registrations/club/bad-id'],
    ['POST', '/api/registrations/post/bad-id'],
    ['GET', '/api/events/club/zzz'],
    ['GET', '/api/comments/abc'],
    ['GET', '/api/lost-found/xyz']
  ]) {
    const r = await call(path, { method })
    assert.equal(r.status, 400, `${method} ${path} should be 400, got ${r.status}`)
  }
})

test('protected routes reject missing or bad tokens', async () => {
  for (const [method, path] of [
    ['GET', '/api/auth/me'],
    ['GET', '/api/users/profile'],
    ['GET', '/api/notifications/my'],
    ['GET', '/api/admin/users'],
    ['POST', '/api/posts'],
    ['PATCH', '/api/posts/507f1f77bcf86cd799439011/toggle-close'],
    ['GET', '/api/registrations/all'],
    ['GET', '/api/registrations/club/507f1f77bcf86cd799439011'],
    ['POST', '/api/registrations/post/507f1f77bcf86cd799439011'],
    ['GET', '/api/clubs/join-requests/my'],
    ['GET', '/api/clubs/507f1f77bcf86cd799439011/join-requests'],
    ['PUT', '/api/clubs/join-requests/507f1f77bcf86cd799439011']
  ]) {
    assert.equal((await call(path, { method })).status, 401, `${method} ${path}`)
  }
  const bad = await call('/api/auth/me', { headers: { Authorization: 'Bearer nope' } })
  assert.equal(bad.status, 401)
})

test('signed token for a missing user is still rejected cleanly', async () => {
  // Fails at the DB lookup -> caught by middleware -> 401 (never a crash)
  const token = jwt.sign({ userId: '507f1f77bcf86cd799439011' }, process.env.JWT_SECRET)
  const original = require('../models/User').findById
  require('../models/User').findById = () => ({ select: async () => null })
  const r = await call('/api/auth/me', { headers: { Authorization: `Bearer ${token}` } })
  require('../models/User').findById = original
  assert.equal(r.status, 401)
})

test('auth input validation happens before touching the database', async () => {
  assert.equal((await call('/api/auth/login', { method: 'POST', body: '{}' })).status, 400)
  assert.equal((await call('/api/auth/register', { method: 'POST', body: '{}' })).status, 400)
  const badEmail = await call('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      name: 'A', email: 'nope', password: 'secret1', rollNumber: '1', course: 'x', year: '1', division: 'A'
    })
  })
  assert.equal(badEmail.status, 400)
  assert.equal((await call('/api/auth/forgot-password', { method: 'POST', body: '{}' })).status, 400)
  assert.equal((await call('/api/auth/reset-password', { method: 'POST', body: '{}' })).status, 400)
})

test('invalid JSON body returns 400', async () => {
  const r = await call('/api/auth/login', { method: 'POST', body: '{bad json' })
  assert.equal(r.status, 400)
})

test('rate limiter blocks after the limit', async () => {
  const limiter = createRateLimiter({ windowMs: 1000, max: 2 })
  const results = []
  for (let i = 0; i < 3; i++) {
    const res = {
      headers: {},
      setHeader(k, v) { this.headers[k] = v },
      status(code) { this.code = code; return this },
      json() { results.push(this.code) }
    }
    limiter({ ip: '1.2.3.4' }, res, () => results.push(200))
  }
  assert.deepEqual(results, [200, 200, 429])
})
