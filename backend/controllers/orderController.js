import Order from '../models/Order.js'
import Product from '../models/Product.js'
import ApiError from '../utils/ApiError.js'
import asyncHandler from '../utils/asyncHandler.js'
import {
  adjustProductStock,
  findOrderByIdentifier,
  generateOrderId,
  isCodPaymentMethod,
  isUpiPaymentMethod,
  isValidUpiId,
  resolveCheckoutPayload,
  saveCustomerShippingAddress,
  validateCheckoutContactAndAddress,
} from '../utils/orderHelpers.js'

const CANCELLABLE_STATUSES = new Set(['Order Placed', 'Confirmed', 'Processing'])

export { adjustProductStock }

export const createOrder = asyncHandler(async (req, res) => {
  const {
    customerName,
    email,
    phone,
    address,
    paymentMethod = 'Cash on Delivery',
    upiId,
    couponCode,
    items: bodyItems,
  } = req.body

  const isCod = isCodPaymentMethod(paymentMethod)
  const isUpi = isUpiPaymentMethod(paymentMethod)

  if (!isCod && !isUpi) {
    throw new ApiError(
      400,
      'Razorpay online payments must be created and verified through /api/payment/create-order.'
    )
  }

  if (isUpi && !isValidUpiId(upiId)) {
    throw new ApiError(400, 'Please enter a valid UPI ID (e.g. yourname@okaxis).')
  }

  const validated = validateCheckoutContactAndAddress({ customerName, email, phone, address })
  const { cart, resolvedOrderItems, productUpdates, couponDoc, couponCode: appliedCoupon, summary } =
    await resolveCheckoutPayload({
      userId: req.user._id,
      couponCode,
      sourceItemsOverride: bodyItems,
    })

  for (const u of productUpdates) {
    await adjustProductStock(u.productDoc, u.color, u.variant, -u.qty)
  }

  if (couponDoc && summary.couponDiscount > 0) {
    couponDoc.usedCount += 1
    await couponDoc.save()
  }

  const orderId = await generateOrderId()
  const trimmedUpiId = isUpi ? String(upiId).trim() : undefined

  const order = await Order.create({
    orderId,
    user: req.user._id,
    customerName: validated.customerName,
    email: validated.email,
    phone: validated.phone,
    address: validated.address,
    items: resolvedOrderItems,
    paymentMethod: isUpi ? 'UPI' : 'Cash on Delivery',
    paymentGateway: isUpi ? 'upi' : 'cod',
    ...(trimmedUpiId ? { upiId: trimmedUpiId } : {}),
    paymentStatus: isUpi ? 'Paid' : 'Pending',
    paymentVerified: isUpi,
    ...(isUpi ? { paidAt: new Date() } : {}),
    status: 'Confirmed',
    statusHistory: [
      { status: 'Order Placed', note: 'Order received by NEXORA' },
      {
        status: 'Confirmed',
        note: isUpi
          ? `UPI payment confirmed (${trimmedUpiId})`
          : 'Cash on Delivery order confirmed',
      },
    ],
    couponCode: appliedCoupon,
    subtotal: summary.subtotal,
    discount: summary.couponDiscount,
    shipping: summary.shippingFee,
    total: summary.total,
  })

  if (cart) {
    cart.items = []
    cart.appliedCouponCode = null
    await cart.save()
  }

  await saveCustomerShippingAddress(req.user._id, {
    ...validated.address,
    label: address.label,
  })

  res.status(201).json({
    success: true,
    message: `Order ${order.orderId} placed successfully!`,
    order,
  })
})

export const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 })
  res.json({ success: true, orders })
})

export const getOrderById = asyncHandler(async (req, res) => {
  const order = await findOrderByIdentifier(req.params.id)
  if (!order) throw new ApiError(404, 'Order not found.')

  const isOwner = order.user && order.user.toString() === req.user._id.toString()
  if (!isOwner && req.user.role !== 'admin') {
    throw new ApiError(403, 'You are not authorized to view this order.')
  }

  res.json({ success: true, order })
})

export const trackOrder = asyncHandler(async (req, res) => {
  const order = await findOrderByIdentifier(req.params.orderId)
  if (!order) throw new ApiError(404, 'No order found with that Order ID.')

  const isOwnerOrAdmin =
    req.user &&
    (req.user.role === 'admin' ||
      (order.user && order.user.toString() === req.user._id.toString()))

  res.json({
    success: true,
    order: {
      id: order.orderId,
      orderId: order.orderId,
      date: order.date,
      status: order.status,
      paymentStatus: order.paymentStatus,
      paymentMethod: order.paymentMethod,
      subtotal: order.subtotal,
      discount: order.discount,
      shipping: order.shipping,
      total: order.total,
      ...(isOwnerOrAdmin ? { phone: order.phone, customerName: order.customerName } : {}),
      address: isOwnerOrAdmin
        ? order.address
        : {
            city: order.address?.city,
            state: order.address?.state,
          },
      items: order.items,
      statusHistory: order.statusHistory,
    },
  })
})

export const cancelOrder = asyncHandler(async (req, res) => {
  const order = await findOrderByIdentifier(req.params.id)
  if (!order) throw new ApiError(404, 'Order not found.')

  const isOwner = order.user && order.user.toString() === req.user._id.toString()
  if (!isOwner && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized to cancel this order.')
  }

  if (!CANCELLABLE_STATUSES.has(order.status)) {
    throw new ApiError(
      400,
      `Order cannot be cancelled once it is "${order.status}".`
    )
  }

  const shouldRestoreStock =
    order.paymentGateway !== 'razorpay' || order.paymentVerified || order.paymentStatus === 'Paid'
  if (shouldRestoreStock) {
    for (const item of order.items) {
      const productDoc = await Product.findById(item.product)
      if (productDoc) {
        await adjustProductStock(productDoc, item.color, item.variant, item.quantity)
      }
    }
  }

  order.status = 'Cancelled'
  order.cancelledAt = new Date()
  order.cancelReason = req.body.reason?.trim() || 'Cancelled by request'
  if (order.paymentStatus === 'Paid') {
    order.paymentStatus = 'Refunded'
  }
  order.statusHistory.push({
    status: 'Cancelled',
    note: order.cancelReason,
  })

  await order.save()
  res.json({
    success: true,
    message: `Order ${order.orderId} has been cancelled.`,
    order,
  })
})
