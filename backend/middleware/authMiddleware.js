import jwt from 'jsonwebtoken'
import User from '../models/User.js'
import ApiError from '../utils/ApiError.js'
import asyncHandler from '../utils/asyncHandler.js'
import { getJwtSecret } from '../utils/pricing.js'

const extractBearerToken = (req) => {
  const authHeader = req.headers.authorization || ''
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim()
  }
  return null
}

const resolveActiveUserFromToken = async (token) => {
  let decoded
  try {
    decoded = jwt.verify(token, getJwtSecret())
  } catch {
    throw new ApiError(401, 'Invalid or expired authentication token.')
  }

  const user = await User.findById(decoded.id).select('-password')
  if (!user || !user.isActive) {
    throw new ApiError(401, 'User account is unavailable or deactivated.')
  }
  return user
}

// Customer protection: accepts Bearer token or customer cookie ONLY
export const protect = asyncHandler(async (req, _res, next) => {
  const token = extractBearerToken(req) || req.cookies?.nexora_customer_token || null
  if (!token) {
    throw new ApiError(401, 'Customer authentication required. Please log in to continue.')
  }

  req.user = await resolveActiveUserFromToken(token)
  next()
})

// Admin protection: accepts Bearer token or admin cookie ONLY (never accepts customer cookie)
export const protectAdmin = asyncHandler(async (req, _res, next) => {
  const token = extractBearerToken(req) || req.cookies?.nexora_admin_token || null
  if (!token) {
    throw new ApiError(401, 'Administrator authentication required.')
  }

  const user = await resolveActiveUserFromToken(token)
  req.user = user
  req.admin = user
  next()
})

// Allows either authenticated admin or customer (used for shared review management)
export const protectAny = asyncHandler(async (req, _res, next) => {
  const token =
    extractBearerToken(req) ||
    req.cookies?.nexora_admin_token ||
    req.cookies?.nexora_customer_token ||
    null
  if (!token) {
    throw new ApiError(401, 'Authentication required. Please log in to continue.')
  }

  req.user = await resolveActiveUserFromToken(token)
  next()
})

export const optionalProtect = asyncHandler(async (req, _res, next) => {
  const token = extractBearerToken(req) || req.cookies?.nexora_customer_token || null
  if (!token) return next()
  try {
    req.user = await resolveActiveUserFromToken(token)
  } catch {
    // Ignore optional invalid token cleanly
  }
  next()
})

export const authorizeRoles = (...roles) => (req, _res, next) => {
  if (!req.user) {
    return next(new ApiError(401, 'Authentication required.'))
  }
  if (!roles.includes(req.user.role)) {
    return next(new ApiError(403, 'Access denied. Admin privileges required.'))
  }
  next()
}

export const adminOnly = authorizeRoles('admin')
