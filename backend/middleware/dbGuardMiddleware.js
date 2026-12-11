import { isDbConnected } from '../config/db.js'
import ApiError from '../utils/ApiError.js'

export const requireDb = (_req, _res, next) => {
  if (!isDbConnected()) {
    return next(
      new ApiError(
        503,
        'Database is not connected yet. Set MONGODB_URI in backend/.env and restart the server.'
      )
    )
  }
  next()
}
