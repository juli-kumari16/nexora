import Cart from '../models/Cart.js'
import Coupon from '../models/Coupon.js'
import ApiError from '../utils/ApiError.js'
import asyncHandler from '../utils/asyncHandler.js'
import { findProductByIdentifier } from './productController.js'
import { computeOrderSummary, resolveProductSelection } from '../utils/pricing.js'

const buildItemKey = (productCode, color, variant) =>
  `${productCode}::${color || 'Standard'}::${variant || 'Standard'}`

const serializeCart = async (cartDoc) => {
  if (!cartDoc) {
    return {
      items: [],
      totalItems: 0,
      subtotal: 0,
      productSavings: 0,
      couponDiscount: 0,
      appliedCoupon: null,
      shippingFee: 0,
      total: 0,
    }
  }

  await cartDoc.populate('items.product')

  const detailedItems = []
  const resolvedForTotals = []

  for (const entry of cartDoc.items) {
    if (!entry.product) continue
    const selection = resolveProductSelection(entry.product, entry.color, entry.variant)
    const lineTotal = selection.unitPrice * entry.quantity

    const line = {
      key: entry.itemKey,
      productId: entry.product.legacyId || entry.product._id.toString(),
      mongoProductId: entry.product._id.toString(),
      product: entry.product.toJSON(),
      color: selection.color,
      variant: selection.variant,
      image: selection.image,
      unitPrice: selection.unitPrice,
      originalPrice: selection.originalPrice,
      availableStock: selection.stock,
      quantity: entry.quantity,
      lineTotal,
      lineOriginalTotal: selection.originalPrice * entry.quantity,
    }

    detailedItems.push(line)
    resolvedForTotals.push({
      price: selection.unitPrice,
      originalPrice: selection.originalPrice,
      quantity: entry.quantity,
      lineTotal,
    })
  }

  let couponDoc = null
  if (cartDoc.appliedCouponCode) {
    couponDoc = await Coupon.findOne({ code: cartDoc.appliedCouponCode })
  }

  const summary = computeOrderSummary(resolvedForTotals, couponDoc)

  return {
    items: detailedItems,
    totalItems: detailedItems.reduce((sum, i) => sum + i.quantity, 0),
    subtotal: summary.subtotal,
    productSavings: summary.productSavings,
    couponDiscount: summary.couponDiscount,
    appliedCoupon:
      couponDoc && summary.couponStatus?.valid
        ? {
            code: couponDoc.code,
            type: couponDoc.type,
            value: couponDoc.value,
            label: couponDoc.label,
          }
        : null,
    shippingFee: summary.shippingFee,
    total: summary.total,
  }
}

export const getCart = asyncHandler(async (req, res) => {
  let cart = await Cart.findOne({ user: req.user._id })
  if (!cart) {
    cart = await Cart.create({ user: req.user._id, items: [] })
  }
  const data = await serializeCart(cart)
  res.json({ success: true, ...data })
})

export const addToCart = asyncHandler(async (req, res) => {
  const { productId, color, variant, quantity = 1 } = req.body
  if (!productId) throw new ApiError(400, 'productId is required.')

  const product = await findProductByIdentifier(productId)
  if (!product || product.isActive === false) {
    throw new ApiError(404, 'Product not found.')
  }

  const qtyToAdd = Math.max(1, parseInt(quantity, 10) || 1)
  const selection = resolveProductSelection(product, color, variant)

  if (selection.stock <= 0) {
    throw new ApiError(400, 'This product variant is currently out of stock.')
  }

  const productCode = product.legacyId || product._id.toString()
  const itemKey = buildItemKey(productCode, selection.color, selection.variant)

  let cart = await Cart.findOne({ user: req.user._id })
  if (!cart) {
    cart = new Cart({ user: req.user._id, items: [] })
  }

  const existing = cart.items.find((i) => i.itemKey === itemKey)
  if (existing) {
    const nextQty = Math.min(selection.stock, existing.quantity + qtyToAdd)
    if (nextQty === existing.quantity) {
      throw new ApiError(400, `Maximum available stock (${selection.stock}) already in cart.`)
    }
    existing.quantity = nextQty
  } else {
    cart.items.push({
      itemKey,
      product: product._id,
      productCode,
      color: selection.color,
      variant: selection.variant,
      quantity: Math.min(selection.stock, qtyToAdd),
    })
  }

  await cart.save()
  const data = await serializeCart(cart)
  res.status(200).json({
    success: true,
    message: existing
      ? `Updated ${product.name} quantity.`
      : `Added ${product.name} to cart.`,
    ...data,
  })
})

export const updateCartItemQuantity = asyncHandler(async (req, res) => {
  const itemKey = decodeURIComponent(req.params.itemKey)
  const nextQuantity = parseInt(req.body.quantity, 10)

  if (Number.isNaN(nextQuantity) || nextQuantity < 1) {
    throw new ApiError(400, 'Quantity must be a positive integer.')
  }

  const cart = await Cart.findOne({ user: req.user._id }).populate('items.product')
  if (!cart) throw new ApiError(404, 'Cart not found.')

  const item = cart.items.find((i) => i.itemKey === itemKey)
  if (!item) throw new ApiError(404, 'Cart item not found.')

  const selection = resolveProductSelection(item.product, item.color, item.variant)
  item.quantity = Math.max(1, Math.min(selection.stock || 99, nextQuantity))

  await cart.save()
  const data = await serializeCart(cart)
  res.json({ success: true, ...data })
})

export const removeCartItem = asyncHandler(async (req, res) => {
  const itemKey = decodeURIComponent(req.params.itemKey)
  const cart = await Cart.findOne({ user: req.user._id })
  if (!cart) throw new ApiError(404, 'Cart not found.')

  cart.items = cart.items.filter((i) => i.itemKey !== itemKey)
  await cart.save()

  const data = await serializeCart(cart)
  res.json({ success: true, message: 'Removed item from cart.', ...data })
})

export const clearCart = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id })
  if (cart) {
    cart.items = []
    cart.appliedCouponCode = null
    await cart.save()
  }
  const data = await serializeCart(cart)
  res.json({ success: true, message: 'Cart cleared.', ...data })
})
