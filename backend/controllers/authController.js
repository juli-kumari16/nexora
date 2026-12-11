import User from '../models/User.js'
import Address from '../models/Address.js'
import ApiError from '../utils/ApiError.js'
import asyncHandler from '../utils/asyncHandler.js'
import { signJwtToken } from '../utils/pricing.js'

const CUSTOMER_COOKIE = 'nexora_customer_token'
const ADMIN_COOKIE = 'nexora_admin_token'

const cookieOptions = (maxAge) => ({
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  ...(maxAge !== undefined ? { maxAge } : {}),
})

const setCustomerCookie = (res, token) => {
  res.cookie(CUSTOMER_COOKIE, token, cookieOptions(7 * 24 * 60 * 60 * 1000))
}

const setAdminCookie = (res, token) => {
  res.cookie(ADMIN_COOKIE, token, cookieOptions(7 * 24 * 60 * 60 * 1000))
}

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, confirmPassword, phone, role } = req.body

  if (role !== undefined && String(role).trim().toLowerCase() !== 'customer') {
    throw new ApiError(403, 'Public registration only creates customer accounts.')
  }

  if (!name?.trim() || !email?.trim() || !phone?.trim() || !password) {
    throw new ApiError(400, 'Full name, email, phone number, and password are required.')
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim())) {
    throw new ApiError(400, 'Please provide a valid email address.')
  }
  if (!/^[+\d\s()-]{7,20}$/.test(String(phone).trim())) {
    throw new ApiError(400, 'Please provide a valid phone number.')
  }
  if (String(password).length < 6) {
    throw new ApiError(400, 'Password must be at least 6 characters long.')
  }
  if (confirmPassword !== undefined && String(password) !== String(confirmPassword)) {
    throw new ApiError(400, 'Password confirmation does not match.')
  }

  const normalizedEmail = String(email).trim().toLowerCase()
  const existingUser = await User.findOne({ email: normalizedEmail })
  if (existingUser) {
    throw new ApiError(409, 'An account with this email already exists.')
  }

  const user = await User.create({
    name: String(name).trim(),
    email: normalizedEmail,
    password: String(password),
    phone: String(phone).trim(),
    role: 'customer',
    tier: 'NEXORA Member',
  })

  const token = signJwtToken(user._id.toString(), user.role)
  setCustomerCookie(res, token)

  res.status(201).json({
    success: true,
    message: `Account created for ${user.name}!`,
    token,
    user: user.toJSON(),
  })
})

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body

  if (!email?.trim() || !password) {
    throw new ApiError(400, 'Email and password are required.')
  }

  const normalizedEmail = String(email).trim().toLowerCase()
  const user = await User.findOne({ email: normalizedEmail }).select('+password')
  if (!user) {
    throw new ApiError(401, 'No registered account found with this email. Please create an account first.')
  }
  if (!(await user.comparePassword(String(password)))) {
    throw new ApiError(401, 'Incorrect email or password.')
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Account is deactivated. Please contact support.')
  }

  if (user.role === 'admin') {
    throw new ApiError(403, 'Administrators must sign in through the Admin Login page.')
  }

  const token = signJwtToken(user._id.toString(), user.role)
  setCustomerCookie(res, token)

  res.json({
    success: true,
    message: `Welcome back, ${user.name}!`,
    token,
    user: user.toJSON(),
  })
})

export const adminRegister = asyncHandler(async (req, res) => {
  const { name, email, phone, password, confirmPassword, adminKey } = req.body

  const expectedKey = process.env.ADMIN_REGISTRATION_KEY?.trim()
  if (!expectedKey || expectedKey === 'CHANGE_ME_ADMIN_INVITE_KEY') {
    throw new ApiError(500, 'ADMIN_REGISTRATION_KEY is not configured in backend/.env.')
  }
  if (!adminKey || String(adminKey).trim() !== expectedKey) {
    throw new ApiError(403, 'Invalid Admin Invite Key. Administrator creation denied.')
  }

  if (!name?.trim() || !email?.trim() || !phone?.trim() || !password) {
    throw new ApiError(400, 'Full name, email, phone number, and password are required.')
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim())) {
    throw new ApiError(400, 'Please provide a valid email address.')
  }
  if (!/^[+\d\s()-]{7,20}$/.test(String(phone).trim())) {
    throw new ApiError(400, 'Please provide a valid phone number.')
  }
  if (String(password).length < 6) {
    throw new ApiError(400, 'Password must be at least 6 characters long.')
  }
  if (confirmPassword !== undefined && String(password) !== String(confirmPassword)) {
    throw new ApiError(400, 'Password confirmation does not match.')
  }

  const normalizedEmail = String(email).trim().toLowerCase()
  const existingUser = await User.findOne({ email: normalizedEmail })
  if (existingUser) {
    throw new ApiError(409, 'An account with this email already exists.')
  }

  const admin = await User.create({
    name: String(name).trim(),
    email: normalizedEmail,
    password: String(password),
    phone: String(phone).trim(),
    role: 'admin',
    tier: 'Store Administrator',
  })

  const token = signJwtToken(admin._id.toString(), admin.role)
  setAdminCookie(res, token)

  res.status(201).json({
    success: true,
    message: `Admin account created for ${admin.name}!`,
    token,
    user: admin.toJSON(),
  })
})

export const adminLogin = asyncHandler(async (req, res) => {
  const { email, password } = req.body

  if (!email?.trim() || !password) {
    throw new ApiError(400, 'Admin email and password are required.')
  }

  const normalizedEmail = String(email).trim().toLowerCase()
  const user = await User.findOne({ email: normalizedEmail }).select('+password')
  if (!user) {
    throw new ApiError(401, 'No admin account found with this email. Please create an admin account first.')
  }
  if (!(await user.comparePassword(String(password)))) {
    throw new ApiError(401, 'Invalid admin email or password.')
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Admin account is deactivated.')
  }

  if (user.role !== 'admin') {
    throw new ApiError(403, 'Access denied. Administrator privileges are required.')
  }

  const token = signJwtToken(user._id.toString(), user.role)
  setAdminCookie(res, token)

  res.json({
    success: true,
    message: `Welcome back, ${user.name}!`,
    token,
    user: user.toJSON(),
  })
})

export const getAdminMe = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    user: req.user.toJSON(),
  })
})

export const adminLogout = asyncHandler(async (_req, res) => {
  res.clearCookie(ADMIN_COOKIE, cookieOptions())
  res.json({ success: true, message: 'Admin session signed out.' })
})

export const logout = asyncHandler(async (_req, res) => {
  res.clearCookie(CUSTOMER_COOKIE, cookieOptions())
  res.json({ success: true, message: 'Signed out successfully.' })
})

export const getMe = asyncHandler(async (req, res) => {
  const addresses = await Address.find({ user: req.user._id }).sort({
    isDefault: -1,
    createdAt: -1,
  })
  res.json({
    success: true,
    user: req.user.toJSON(),
    addresses,
  })
})

export const updateProfile = asyncHandler(async (req, res) => {
  if (req.body.role !== undefined || req.body.isActive !== undefined || req.body.tier !== undefined) {
    throw new ApiError(403, 'Role and account privilege changes are forbidden.')
  }
  const { name, phone, email } = req.body
  const user = await User.findById(req.user._id)
  if (!user) throw new ApiError(404, 'User not found.')

  if (name !== undefined) {
    if (!String(name).trim()) throw new ApiError(400, 'Name cannot be empty.')
    user.name = String(name).trim()
  }
  if (phone !== undefined) {
    user.phone = String(phone).trim()
  }
  if (email !== undefined) {
    const nextEmail = String(email).trim().toLowerCase()
    if (nextEmail !== user.email) {
      const taken = await User.findOne({ email: nextEmail })
      if (taken) throw new ApiError(409, 'Email address is already in use.')
      user.email = nextEmail
    }
  }

  await user.save()
  res.json({
    success: true,
    message: 'Profile updated successfully.',
    user: user.toJSON(),
  })
})

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body
  if (!currentPassword || !newPassword) {
    throw new ApiError(400, 'Current password and new password are required.')
  }
  if (String(newPassword).length < 6) {
    throw new ApiError(400, 'New password must be at least 6 characters long.')
  }

  const user = await User.findById(req.user._id).select('+password')
  if (!user) throw new ApiError(404, 'User not found.')

  const isMatch = await user.comparePassword(String(currentPassword))
  if (!isMatch) {
    throw new ApiError(401, 'Current password is incorrect.')
  }

  user.password = String(newPassword)
  await user.save()

  res.json({ success: true, message: 'Password updated successfully.' })
})

export const getAddresses = asyncHandler(async (req, res) => {
  const addresses = await Address.find({ user: req.user._id }).sort({
    isDefault: -1,
    createdAt: -1,
  })
  res.json({ success: true, addresses })
})

export const addAddress = asyncHandler(async (req, res) => {
  const { label, name, phone, addressLine, city, state, pinCode, isDefault } = req.body
  if (!name?.trim() || !phone?.trim() || !addressLine?.trim() || !city?.trim() || !state?.trim() || !pinCode?.trim()) {
    throw new ApiError(400, 'All required shipping address fields must be provided.')
  }

  const count = await Address.countDocuments({ user: req.user._id })
  const makeDefault = Boolean(isDefault) || count === 0

  if (makeDefault) {
    await Address.updateMany({ user: req.user._id }, { isDefault: false })
  }

  const address = await Address.create({
    user: req.user._id,
    label: label?.trim() || 'Home',
    name: name.trim(),
    phone: phone.trim(),
    addressLine: addressLine.trim(),
    city: city.trim(),
    state: state.trim(),
    pinCode: pinCode.trim(),
    isDefault: makeDefault,
  })

  res.status(201).json({ success: true, message: 'Address saved.', address })
})

export const setDefaultAddress = asyncHandler(async (req, res) => {
  const address = await Address.findOne({ _id: req.params.id, user: req.user._id })
  if (!address) throw new ApiError(404, 'Address not found.')

  await Address.updateMany({ user: req.user._id }, { isDefault: false })
  address.isDefault = true
  await address.save()

  res.json({ success: true, message: 'Default delivery address updated.', address })
})

export const deleteAddress = asyncHandler(async (req, res) => {
  const address = await Address.findOneAndDelete({ _id: req.params.id, user: req.user._id })
  if (!address) throw new ApiError(404, 'Address not found.')

  if (address.isDefault) {
    const fallback = await Address.findOne({ user: req.user._id }).sort({ createdAt: -1 })
    if (fallback) {
      fallback.isDefault = true
      await fallback.save()
    }
  }

  res.json({ success: true, message: 'Address removed.' })
})
