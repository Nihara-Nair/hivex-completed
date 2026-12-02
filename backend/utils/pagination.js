// Optional pagination: only applied when the client sends ?limit=
// (keeps existing frontend calls that expect full arrays working).
const getPage = (req) => {
  const limit = parseInt(req.query.limit, 10)
  if (!limit || limit < 1) return null
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1)
  const safeLimit = Math.min(limit, 100)
  return { skip: (page - 1) * safeLimit, limit: safeLimit }
}

const applyPage = (req, query) => {
  const pg = getPage(req)
  return pg ? query.skip(pg.skip).limit(pg.limit) : query
}

module.exports = { getPage, applyPage }
