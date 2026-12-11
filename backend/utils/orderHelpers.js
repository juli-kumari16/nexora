import Address from '../models/Address.js'
import Cart from '../models/Cart.js'
import Coupon from '../models/Coupon.js'
import Order from '../models/Order.js'
import Product from '../models/Product.js'
import { findProductByIdentifier } from '../controllers/productController.js'
import ApiError from './ApiError.js'
import {
  computeOrderSummary,
  evaluateCoupon,
  resolveProductSelection,
} from './pricing.js'
import { isValidObjectId } from './sanitize.js'

export const isCodPaymentMethod = (paymentMethod = '') => {
  const normalized = String(paymentMethod).trim().toLowerCase()
  return normalized === 'cod' || normalized.includes('cash')
}

export const isUpiPaymentMethod = (paymentMethod = '') =>
  String(paymentMethod).trim().toLowerCase() === 'upi'

export const isValidUpiId = (upiId = '') =>
  /^[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9.-]{2,}$/.test(String(upiId || '').trim())

export async function findOrderByIdentifier(identifier) {
  if (!identifier) return null
  if (isValidObjectId(identifier)) {
    const byId = await Order.findById(identifier)
    if (byId) return byId
  }
  return Order.findOne({
    orderId: new RegExp(
      `^${String(identifier).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`,
      'i'
    ),
  })
}

export async function generateOrderId() {
  for (let i = 0; i < 6; i++) {
    const candidate = `NX-${Math.floor(10000 + Math.random() * 89999)}`
    const exists = await Order.exists({ orderId: candidate })
    if (!exists) return candidate
  }
  return `NX-${Date.now().toString().slice(-6)}`
}

export async function adjustProductStock(productDoc, colorName, variantLabel, delta) {
  const selection = resolveProductSelection(productDoc, colorName, variantLabel)
  if (delta < 0 && selection.stock + delta < 0) {
    throw new ApiError(
      400,
      `Insufficient stock for ${productDoc.name} (${selection.color} / ${selection.variant}). Only ${selection.stock} available.`
    )
  }

  productDoc.stock = Math.max(0, (productDoc.stock || 0) + delta)

  if (selection.matchedConfig) {
    const idx = productDoc.variantConfigs.findIndex(
      (vc) => vc.label.toLowerCase() === selection.matchedConfig.label.toLowerCase()
    )
    if (idx !== -1 && typeof productDoc.variantConfigs[idx].stock === 'number') {
      productDoc.variantConfigs[idx].stock = Math.max(
        0,
        productDoc.variantConfigs[idx].stock + delta
      )
    }
  }

  if (selection.matchedColor) {
    const idx = productDoc.colors.findIndex(
      (c) => c.name.toLowerCase() === selection.matchedColor.name.toLowerCase()
    )
    if (idx !== -1 && typeof productDoc.colors[idx].stock === 'number') {
      productDoc.colors[idx].stock = Math.max(0, productDoc.colors[idx].stock + delta)
    }
  }

  await productDoc.save()
}

export function validateCheckoutContactAndAddress({ customerName, email, phone, address }) {
  if (!customerName?.trim() || !email?.trim() || !phone?.trim()) {
    throw new ApiError(400, 'Customer name, email, and phone number are required.')
  }
  if (
    !address ||
    !address.addressLine?.trim() ||
    !address.city?.trim() ||
    !address.state?.trim() ||
    !address.pinCode?.trim()
  ) {
    throw new ApiError(400, 'Complete shipping address is required.')
  }

  return {
    customerName: customerName.trim(),
    email: email.trim().toLowerCase(),
    phone: phone.trim(),
    address: {
      name: address.name?.trim() || customerName.trim(),
      phone: address.phone?.trim() || phone.trim(),
      addressLine: address.addressLine.trim(),
      city: address.city.trim(),
      state: address.state.trim(),
      pinCode: address.pinCode.trim(),
      label: address.label?.trim() || '',
    },
  }
}

/**
 * Resolves cart/order items from MongoDB Cart (primary) or validated item identifiers,
 * recomputes authoritative prices, coupons, shipping, and totals on the backend.
 */
export async function resolveCheckoutPayload({
  userId,
  couponCode,
  sourceItemsOverride,
  preferMongoCart = false,
}) {
  const cart = await Cart.findOne({ user: userId })
  let sourceItems = []

  if (preferMongoCart && cart?.items?.length > 0) {
    sourceItems = cart.items
  } else if (Array.isArray(sourceItemsOverride) && sourceItemsOverride.length > 0) {
    sourceItems = sourceItemsOverride
  } else {
    sourceItems = cart?.items || []
  }

  if (!sourceItems || sourceItems.length === 0) {
    throw new ApiError(400, 'Cannot create an order with an empty cart.')
  }

  const resolvedOrderItems = []
  const productUpdates = []

  for (const entry of sourceItems) {
    const qty = Math.max(1, parseInt(entry.quantity, 10) || 1)
    const pid = entry.productId || entry.product?.toString()
    const productDoc = await findProductByIdentifier(pid)

    if (!productDoc || productDoc.isActive === false) {
      throw new ApiError(404, `Product ${pid} is unavailable.`)
    }

    const selection = resolveProductSelection(productDoc, entry.color, entry.variant)
    if (selection.stock < qty) {
      throw new ApiError(
        400,
        `Only ${selection.stock} unit(s) of ${productDoc.name} (${selection.color}) available.`
      )
    }

    const lineTotal = selection.unitPrice * qty
    resolvedOrderItems.push({
      product: productDoc._id,
      productId: productDoc.legacyId || productDoc._id.toString(),
      name: productDoc.name,
      brand: productDoc.brand,
      image: selection.image,
      color: selection.color,
      variant: selection.variant,
      price: selection.unitPrice,
      originalPrice: selection.originalPrice,
      quantity: qty,
      lineTotal,
    })

    productUpdates.push({
      productDoc,
      color: selection.color,
      variant: selection.variant,
      qty,
    })
  }

  const codeToUse = (couponCode || cart?.appliedCouponCode || '')?.trim().toUpperCase()
  let couponDoc = null
  if (codeToUse) {
    couponDoc = await Coupon.findOne({ code: codeToUse })
    const subtotalPreCheck = resolvedOrderItems.reduce((sum, i) => sum + i.lineTotal, 0)
    const evalRes = evaluateCoupon(couponDoc, subtotalPreCheck)
    if (!evalRes.valid) {
      throw new ApiError(400, evalRes.message)
    }
  }

  const summary = computeOrderSummary(resolvedOrderItems, couponDoc)

  return {
    cart,
    resolvedOrderItems,
    productUpdates,
    couponDoc,
    couponCode: couponDoc && summary.couponDiscount > 0 ? couponDoc.code : null,
    summary,
  }
}

export async function saveCustomerShippingAddress(userId, addressInput) {
  if (!userId || !addressInput?.addressLine || !addressInput?.pinCode) return

  const existingAddresses = await Address.find({ user: userId })
  const alreadySaved = existingAddresses.some(
    (a) =>
      a.addressLine.trim().toLowerCase() === addressInput.addressLine.trim().toLowerCase() &&
      a.pinCode.trim() === addressInput.pinCode.trim()
  )

  if (!alreadySaved) {
    await Address.create({
      user: userId,
      label:
        addressInput.label?.trim() || (existingAddresses.length === 0 ? 'Home' : 'Saved Address'),
      name: addressInput.name,
      phone: addressInput.phone,
      addressLine: addressInput.addressLine,
      city: addressInput.city,
      state: addressInput.state,
      pinCode: addressInput.pinCode,
      isDefault: existingAddresses.length === 0,
    })
  }
}

/**
 * Commits inventory decrement, coupon usage increment, cart clearing, and address saving
 * once an order is confirmed (either COD placement or verified Razorpay payment).
 */
export async function finalizeOrderInventoryAndCart(order) {
  for (const item of order.items) {
    const productDoc = await Product.findById(item.product)
    if (productDoc) {
      await adjustProductStock(productDoc, item.color, item.variant, -item.quantity)
    }
  }

  if (order.couponCode) {
    const couponDoc = await Coupon.findOne({ code: order.couponCode })
    if (couponDoc) {
      couponDoc.usedCount += 1
      await couponDoc.save()
    }
  }

  const cart = await Cart.findOne({ user: order.user })
  if (cart) {
    cart.items = []
    cart.appliedCouponCode = null
    await cart.save()
  }

  await saveCustomerShippingAddress(order.user, order.address)
}
