import express from 'express'
import { protect } from '../middleware/authMiddleware.js'
import {
  createRazorpayOrder,
  getPaymentConfig,
  markRazorpayPaymentFailed,
  verifyRazorpayPayment,
} from '../controllers/paymentController.js'

const router = express.Router()

router.get('/config', protect, getPaymentConfig)
router.post('/create-order', protect, createRazorpayOrder)
router.post('/verify', protect, verifyRazorpayPayment)
router.post('/fail', protect, markRazorpayPaymentFailed)

export default router
