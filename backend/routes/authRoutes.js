import express from 'express'
import {
  register,
  login,
  adminRegister,
  adminLogin,
  adminLogout,
  getAdminMe,
  logout,
  getMe,
  updateProfile,
  changePassword,
  getAddresses,
  addAddress,
  setDefaultAddress,
  deleteAddress,
} from '../controllers/authController.js'
import { protect, protectAdmin, adminOnly } from '../middleware/authMiddleware.js'

const router = express.Router()

// Customer Auth Routes
router.post('/register', register)
router.post('/login', login)
router.post('/logout', logout)

// Separate Admin Auth Routes
router.post('/admin/register', adminRegister)
router.post('/admin/login', adminLogin)
router.post('/admin/logout', adminLogout)
router.get('/admin/me', protectAdmin, adminOnly, getAdminMe)

router.get('/me', protect, getMe)
router.put('/profile', protect, updateProfile)
router.put('/password', protect, changePassword)

router.get('/addresses', protect, getAddresses)
router.post('/addresses', protect, addAddress)
router.put('/addresses/:id/default', protect, setDefaultAddress)
router.delete('/addresses/:id', protect, deleteAddress)

export default router
