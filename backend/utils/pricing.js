import jwt from 'jsonwebtoken'
import ApiError from './ApiError.js'

export const FREE_SHIPPING_THRESHOLD = 999
export const STANDARD_SHIPPING_FEE = 149

export const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET
  if (!secret || secret === 'YOUR_SECRET_KEY' || !secret.trim()) {
    throw new ApiError(
      500,
      'JWT_SECRET is not configured in backend/.env. Please set a secure secret key.'
    )
  }
  return secret
}

export const signJwtToken = (userId, role) =>
  jwt.sign({ id: userId, role }, getJwtSecret(), { expiresIn: '7d' })

export const resolveProductSelection = (product, colorName, variantLabel) => {
  const colors = Array.isArray(product.colors) ? product.colors : []
  const matchedColor = colorName
    ? colors.find(
        (c) => String(c.name || '').trim().toLowerCase() === String(colorName).trim().toLowerCase()
      ) || colors[0]
    : colors[0]

  const variants = Array.isArray(product.variants) ? product.variants : []
  const variantConfigs = Array.isArray(product.variantConfigs) ? product.variantConfigs : []

  const requestedVariant = variantLabel || variants[0] || 'Standard'
  const matchedConfig = variantConfigs.find(
    (vc) =>
      String(vc.label || '').trim().toLowerCase() === String(requestedVariant).trim().toLowerCase()
  )

  const unitPrice =
    typeof matchedConfig?.price === 'number'
      ? matchedConfig.price
      : typeof matchedColor?.price === 'number'
        ? matchedColor.price
        : product.price

  const originalPrice =
    typeof matchedConfig?.originalPrice === 'number'
      ? matchedConfig.originalPrice
      : product.originalPrice || unitPrice

  const availableStock =
    typeof matchedConfig?.stock === 'number'
      ? matchedConfig.stock
      : typeof matchedColor?.stock === 'number'
        ? matchedColor.stock
        : product.stock

  const resolvedImages =
    Array.isArray(matchedColor?.images) && matchedColor.images.length > 0
      ? matchedColor.images
      : product.images || []

  return {
    color: matchedColor?.name || colorName || 'Standard',
    variant: matchedConfig?.label || requestedVariant,
    unitPrice,
    originalPrice,
    stock: Math.max(0, Number(availableStock) || 0),
    image: resolvedImages[0] || product.images?.[0] || '',
    matchedConfig,
    matchedColor,
  }
}

export const evaluateCoupon = (coupon, subtotal) => {
  if (!coupon) {
    return { valid: false, discount: 0, message: 'Invalid coupon code.' }
  }
  if (!coupon.isActive) {
    return { valid: false, discount: 0, message: 'This coupon is currently inactive.' }
  }
  if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
    return { valid: false, discount: 0, message: 'This coupon has expired.' }
  }
  if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
    return { valid: false, discount: 0, message: 'This coupon has reached its usage limit.' }
  }
  if (subtotal < (coupon.minOrder || 0)) {
    return {
      valid: false,
      discount: 0,
      message: `Minimum order of ₹${Number(coupon.minOrder).toLocaleString('en-IN')} required for ${coupon.code}.`,
    }
  }

  let discount = 0
  if (coupon.type === 'percent') {
    discount = Math.round((subtotal * coupon.value) / 100)
    if (coupon.maxDiscount != null) {
      discount = Math.min(discount, coupon.maxDiscount)
    }
  } else {
    discount = coupon.value
  }
  discount = Math.max(0, Math.min(subtotal, discount))

  return {
    valid: true,
    discount,
    message: `Coupon ${coupon.code} applied (${coupon.label || `₹${discount} off`})!`,
  }
}

export const computeOrderSummary = (resolvedLines, coupon = null) => {
  const subtotal = resolvedLines.reduce((sum, item) => sum + item.lineTotal, 0)
  const productSavings = resolvedLines.reduce(
    (sum, item) =>
      sum + Math.max(0, (item.originalPrice || item.price) - item.price) * item.quantity,
    0
  )

  let couponDiscount = 0
  let couponStatus = null
  if (coupon) {
    couponStatus = evaluateCoupon(coupon, subtotal)
    if (couponStatus.valid) {
      couponDiscount = couponStatus.discount
    }
  }

  const shippingFee =
    subtotal === 0 ? 0 : subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE
  const total = Math.max(0, subtotal - couponDiscount + shippingFee)

  return {
    subtotal,
    productSavings,
    couponDiscount,
    shippingFee,
    total,
    couponStatus,
  }
}
