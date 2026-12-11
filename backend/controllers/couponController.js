import Coupon from '../models/Coupon.js'
import Cart from '../models/Cart.js'
import ApiError from '../utils/ApiError.js'
import asyncHandler from '../utils/asyncHandler.js'
import { evaluateCoupon, resolveProductSelection } from '../utils/pricing.js'

export const validateCoupon = asyncHandler(async (req, res) => {
  const { code, subtotal = 0 } = req.body
  if (!code?.trim()) throw new ApiError(400, 'Coupon code is required.')

  const cleanCode = String(code).trim().toUpperCase()
  const coupon = await Coupon.findOne({ code: cleanCode })
  const evaluation = evaluateCoupon(coupon, Number(subtotal) || 0)

  if (!evaluation.valid) {
    throw new ApiError(400, evaluation.message)
  }

  res.json({
    success: true,
    message: evaluation.message,
    discount: evaluation.discount,
    coupon: {
      code: coupon.code,
      type: coupon.type,
      value: coupon.value,
      maxDiscount: coupon.maxDiscount,
      minOrder: coupon.minOrder,
      label: coupon.label,
    },
  })
})

export const applyCouponToCart = asyncHandler(async (req, res) => {
  const { code } = req.body
  if (!code?.trim()) throw new ApiError(400, 'Coupon code is required.')

  const cleanCode = String(code).trim().toUpperCase()
  const coupon = await Coupon.findOne({ code: cleanCode })

  const cart = await Cart.findOne({ user: req.user._id }).populate('items.product')
  const subtotal = (cart?.items || []).reduce((sum, entry) => {
    if (!entry.product) return sum
    const sel = resolveProductSelection(entry.product, entry.color, entry.variant)
    return sum + sel.unitPrice * entry.quantity
  }, 0)

  const evaluation = evaluateCoupon(coupon, subtotal)
  if (!evaluation.valid) {
    throw new ApiError(400, evaluation.message)
  }

  if (cart) {
    cart.appliedCouponCode = coupon.code
    await cart.save()
  }

  res.json({
    success: true,
    message: evaluation.message,
    discount: evaluation.discount,
    coupon: {
      code: coupon.code,
      type: coupon.type,
      value: coupon.value,
      label: coupon.label,
    },
  })
})

export const removeCouponFromCart = asyncHandler(async (req, res) => {
  await Cart.findOneAndUpdate({ user: req.user._id }, { appliedCouponCode: null })
  res.json({ success: true, message: 'Coupon removed.' })
})

export const getAllCoupons = asyncHandler(async (_req, res) => {
  const coupons = await Coupon.find().sort({ createdAt: -1 })
  res.json({ success: true, coupons })
})

export const createCoupon = asyncHandler(async (req, res) => {
  const { code, type, value, maxDiscount, minOrder, label, expiresAt, usageLimit, isActive } =
    req.body
  if (!code?.trim() || !type || value === undefined) {
    throw new ApiError(400, 'Coupon code, type, and value are required.')
  }

  const coupon = await Coupon.create({
    code: String(code).trim().toUpperCase(),
    type,
    value: Number(value),
    maxDiscount: maxDiscount !== undefined && maxDiscount !== null ? Number(maxDiscount) : null,
    minOrder: minOrder !== undefined ? Number(minOrder) : 0,
    label: label?.trim() || '',
    expiresAt: expiresAt || null,
    usageLimit: usageLimit || null,
    isActive: isActive !== undefined ? Boolean(isActive) : true,
  })

  res.status(201).json({ success: true, message: `Coupon ${coupon.code} created.`, coupon })
})

export const updateCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findById(req.params.id)
  if (!coupon) throw new ApiError(404, 'Coupon not found.')

  const fields = ['type', 'value', 'maxDiscount', 'minOrder', 'label', 'isActive', 'expiresAt', 'usageLimit']
  fields.forEach((f) => {
    if (req.body[f] !== undefined) coupon[f] = req.body[f]
  })
  if (req.body.code) coupon.code = String(req.body.code).trim().toUpperCase()

  await coupon.save()
  res.json({ success: true, message: 'Coupon updated.', coupon })
})

export const deleteCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findByIdAndDelete(req.params.id)
  if (!coupon) throw new ApiError(404, 'Coupon not found.')
  res.json({ success: true, message: 'Coupon deleted.' })
})
