import mongoose from 'mongoose'

export const isValidObjectId = (val) =>
  typeof val === 'string' && mongoose.Types.ObjectId.isValid(val)

export const slugify = (text = '') =>
  String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')

export const sanitizePlainObject = (input) => {
  if (Array.isArray(input)) {
    return input.map(sanitizePlainObject)
  }
  if (input && typeof input === 'object') {
    const clean = {}
    for (const [key, value] of Object.entries(input)) {
      if (key.startsWith('$') || key.includes('.')) continue
      clean[key] = sanitizePlainObject(value)
    }
    return clean
  }
  return input
}

export const sanitizeRequestMiddleware = (req, _res, next) => {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizePlainObject(req.body)
  }
  if (req.params && typeof req.params === 'object') {
    req.params = sanitizePlainObject(req.params)
  }
  next()
}
