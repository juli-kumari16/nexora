import express from 'express'
import {
  validateCoupon,
  applyCouponToCart,
  removeCouponFromCart,
  getAllCoupons,
  createCoupon,
  updateCoupon,
  deleteCoupon,
} from '../controllers/couponController.js'
import { protect, protectAdmin, adminOnly } from '../middleware/authMiddleware.js'

const router = express.Router()

router.post('/validate', validateCoupon)
router.post('/apply', protect, applyCouponToCart)
router.delete('/apply', protect, removeCouponFromCart)

router.get('/', protectAdmin, adminOnly, getAllCoupons)
router.post('/', protectAdmin, adminOnly, createCoupon)
router.put('/:id', protectAdmin, adminOnly, updateCoupon)
router.delete('/:id', protectAdmin, adminOnly, deleteCoupon)

export default router
