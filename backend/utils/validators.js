const OBJECT_ID_REGEX = /^[a-f\d]{24}$/i

const isValidId = (id) => typeof id === 'string' && OBJECT_ID_REGEX.test(id)

const escapeRegex = (value = '') =>
  String(value).slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

module.exports = { isValidId, escapeRegex, OBJECT_ID_REGEX }
