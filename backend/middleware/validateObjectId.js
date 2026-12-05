const { isValidId } = require('../utils/validators')

const ID_PARAMS = [
  'id',
  'clubId',
  'eventId',
  'postId',
  'commentId',
  'itemId',
  'userId',
  'queryId',
  'registrationId',
  'requestId'
]

// Registers a param check on a router so a malformed id returns 400
// instead of crashing into a 500 CastError.
const applyIdValidation = (router) => {
  ID_PARAMS.forEach((name) => {
    router.param(name, (req, res, next, value) => {
      if (!isValidId(value)) {
        return res.status(400).json({ message: `Invalid ${name}` })
      }
      next()
    })
  })
}

module.exports = applyIdValidation
