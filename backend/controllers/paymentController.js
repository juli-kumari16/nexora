import crypto from 'crypto'
import Order from '../models/Order.js'
import ApiError from '../utils/ApiError.js'
import asyncHandler from '../utils/asyncHandler.js'
import {
  getRazorpayClient,
  getRazorpayConfig,
  isRazorpayWebhookConfigured,
} from '../config/razorpay.js'
import {
  finalizeOrderInventoryAndCart,
  findOrderByIdentifier,
  generateOrderId,
  resolveCheckoutPayload,
  validateCheckoutContactAndAddress,
} from '../utils/orderHelpers.js'

const getActiveRazorpayClient = (req) => req.app?.get?.('razorpayClient') || getRazorpayClient()

const getActiveKeyConfig = (req) => {
  const override = req.app?.get?.('razorpayConfigOverride')
  if (override) return override
  return getRazorpayConfig()
}

const safeCompareHex = (a = '', b = '') => {
  const cleanA = String(a || '').trim()
  const cleanB = String(b || '').trim()
  if (!cleanA || !cleanB) return false
  const bufA = Buffer.from(cleanA, 'utf8')
  const bufB = Buffer.from(cleanB, 'utf8')
  if (bufA.length !== bufB.length) return false
  return crypto.timingSafeEqual(bufA, bufB)
}

const ordersHaveSameBasket = (existingOrder, resolvedItems, couponCode) => {
  if (!existingOrder || existingOrder.items?.length !== resolvedItems.length) return false
  if ((existingOrder.couponCode || null) !== (couponCode || null)) return false
  return existingOrder.items.every((item, idx) => {
    const next = resolvedItems[idx]
    return (
      String(item.productId) === String(next.productId) &&
      String(item.color) === String(next.color) &&
      String(item.variant) === String(next.variant) &&
      Number(item.quantity) === Number(next.quantity) &&
      Number(item.price) === Number(next.price)
    )
  })
}

export const getPaymentConfig = asyncHandler(async (req, res) => {
  const { keyId } = getActiveKeyConfig(req)
  res.json({
    success: true,
    keyId: keyId && !keyId.toLowerCase().includes('your_test_key_id') ? keyId : '',
    currency: 'INR',
  })
})

/**
 * POST /api/payment/create-order
 * Creates (or reuses an unpaid retryable) MongoDB Order in Pending state and
 * initializes a Razorpay Order in INR using backend-verified pricing.
 */
export const createRazorpayOrder = asyncHandler(async (req, res) => {
  const {
    customerName,
    email,
    phone,
    address,
    couponCode,
    paymentMethod = 'Online Payment',
    items: bodyItems,
    retryOrderId,
  } = req.body

  const validated = validateCheckoutContactAndAddress({ customerName, email, phone, address })
  const {
    resolvedOrderItems,
    couponCode: appliedCoupon,
    summary,
  } = await resolveCheckoutPayload({
    userId: req.user._id,
    couponCode,
    sourceItemsOverride: bodyItems,
    preferMongoCart: true,
  })

  const amountInPaise = Math.round(summary.total * 100)
  if (!Number.isFinite(amountInPaise) || amountInPaise < 100) {
    throw new ApiError(400, 'Payable order amount must be at least ₹1.')
  }

  const razorpay = getActiveRazorpayClient(req)
  const { keyId } = getActiveKeyConfig(req)

  let pendingOrder = null

  if (retryOrderId) {
    const existing = await findOrderByIdentifier(retryOrderId)
    if (!existing) {
      throw new ApiError(404, 'Pending order for retry was not found.')
    }
    if (existing.user?.toString() !== req.user._id.toString()) {
      throw new ApiError(403, 'You are not authorized to retry this order.')
    }
    if (existing.paymentVerified || existing.paymentStatus === 'Paid') {
      throw new ApiError(409, 'This order has already been paid.')
    }
    if (existing.status === 'Cancelled') {
      throw new ApiError(400, 'Cancelled orders cannot be retried.')
    }
    pendingOrder = existing
  } else {
    const recentCutoff = new Date(Date.now() - 30 * 60 * 1000)
    const candidate = await Order.findOne({
      user: req.user._id,
      paymentGateway: 'razorpay',
      paymentVerified: false,
      paymentStatus: { $in: ['Pending', 'Failed'] },
      status: 'Order Placed',
      total: summary.total,
      createdAt: { $gte: recentCutoff },
    }).sort({ createdAt: -1 })

    if (candidate && ordersHaveSameBasket(candidate, resolvedOrderItems, appliedCoupon)) {
      pendingOrder = candidate
    }
  }

  const orderId = pendingOrder ? pendingOrder.orderId : await generateOrderId()

  let rzpOrder
  try {
    rzpOrder = await razorpay.orders.create({
      amount: amountInPaise,
      currency: 'INR',
      receipt: orderId,
      payment_capture: 1,
      notes: {
        orderId,
        userId: req.user._id.toString(),
        customerEmail: validated.email,
      },
    })
  } catch (err) {
    const detail = err?.error?.description || err?.message || 'Failed to create Razorpay order.'
    throw new ApiError(502, `Razorpay order creation failed: ${detail}`)
  }

  const orderPayload = {
    customerName: validated.customerName,
    email: validated.email,
    phone: validated.phone,
    address: validated.address,
    items: resolvedOrderItems,
    paymentMethod: String(paymentMethod || 'Online Payment').trim(),
    paymentGateway: 'razorpay',
    paymentStatus: 'Pending',
    paymentVerified: false,
    razorpayOrderId: rzpOrder.id,
    couponCode: appliedCoupon,
    subtotal: summary.subtotal,
    discount: summary.couponDiscount,
    shipping: summary.shippingFee,
    total: summary.total,
    failedAt: undefined,
    failureReason: undefined,
  }

  if (pendingOrder) {
    Object.assign(pendingOrder, orderPayload)
    await pendingOrder.save()
  } else {
    pendingOrder = await Order.create({
      orderId,
      user: req.user._id,
      ...orderPayload,
      status: 'Order Placed',
      statusHistory: [
        {
          status: 'Order Placed',
          note: 'Awaiting online payment confirmation via Razorpay',
        },
      ],
    })
  }

  res.status(201).json({
    success: true,
    orderId: pendingOrder.orderId,
    razorpayOrderId: rzpOrder.id,
    amount: rzpOrder.amount || amountInPaise,
    currency: rzpOrder.currency || 'INR',
    keyId,
    order: pendingOrder,
  })
})

/**
 * POST /api/payment/verify
 * Verifies Razorpay HMAC SHA256 signature against the server-stored razorpayOrderId,
 * validates payment status via Razorpay API, commits stock/cart side effects,
 * and marks the order as Paid & Confirmed.
 */
export const verifyRazorpayPayment = asyncHandler(async (req, res) => {
  const {
    orderId,
    razorpay_order_id: rzpOrderIdBody,
    razorpay_payment_id: rzpPaymentIdBody,
    razorpay_signature: rzpSignatureBody,
    razorpayOrderId: rzpOrderIdCamel,
    razorpayPaymentId: rzpPaymentIdCamel,
    razorpaySignature: rzpSignatureCamel,
  } = req.body

  const clientRazorpayOrderId = (rzpOrderIdBody || rzpOrderIdCamel || '').trim()
  const razorpayPaymentId = (rzpPaymentIdBody || rzpPaymentIdCamel || '').trim()
  const razorpaySignature = (rzpSignatureBody || rzpSignatureCamel || '').trim()

  if (!razorpayPaymentId || !razorpaySignature) {
    throw new ApiError(400, 'razorpay_payment_id and razorpay_signature are required.')
  }

  let order = null
  if (orderId) {
    order = await findOrderByIdentifier(orderId)
  } else if (clientRazorpayOrderId) {
    order = await Order.findOne({ razorpayOrderId: clientRazorpayOrderId })
  }

  if (!order) {
    throw new ApiError(404, 'Matching order not found.')
  }

  if (order.user?.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'You are not authorized to verify payment for this order.')
  }

  if (!order.razorpayOrderId) {
    throw new ApiError(400, 'This order does not have a server-issued Razorpay order ID.')
  }

  if (clientRazorpayOrderId && clientRazorpayOrderId !== order.razorpayOrderId) {
    throw new ApiError(400, 'Razorpay order ID mismatch detected.')
  }

  const { keySecret } = getActiveKeyConfig(req)
  if (!keySecret) {
    throw new ApiError(503, 'Razorpay secret is not configured on the server.')
  }

  // Always compute HMAC using the server-stored Razorpay order ID
  const expectedSignature = crypto
    .createHmac('sha256', keySecret)
    .update(`${order.razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex')

  if (!safeCompareHex(expectedSignature, razorpaySignature)) {
    if (!order.paymentVerified && order.paymentStatus !== 'Paid') {
      order.paymentStatus = 'Failed'
      order.failedAt = new Date()
      order.failureReason = 'Signature verification mismatch'
      await order.save()
    }
    throw new ApiError(400, 'Payment signature verification failed.')
  }

  if (order.paymentVerified && order.paymentStatus === 'Paid') {
    if (order.razorpayPaymentId === razorpayPaymentId) {
      return res.json({
        success: true,
        alreadyVerified: true,
        message: 'Payment already verified.',
        order,
      })
    }
    throw new ApiError(409, 'This order has already been paid with another transaction.')
  }

  const razorpay = getActiveRazorpayClient(req)
  let rzpPayment
  try {
    rzpPayment = await razorpay.payments.fetch(razorpayPaymentId)
  } catch (err) {
    throw new ApiError(
      502,
      `Unable to fetch payment status from Razorpay: ${err?.error?.description || err?.message || 'Gateway error'}`
    )
  }

  if (!rzpPayment) {
    throw new ApiError(502, 'Razorpay did not return payment details.')
  }

  if (rzpPayment.order_id !== order.razorpayOrderId) {
    throw new ApiError(400, 'Razorpay payment does not belong to this order.')
  }

  if (String(rzpPayment.currency || 'INR').toUpperCase() !== 'INR') {
    throw new ApiError(400, 'Invalid payment currency received from Razorpay.')
  }

  const expectedPaise = Math.round(order.total * 100)
  if (Number(rzpPayment.amount) !== expectedPaise) {
    throw new ApiError(400, 'Paid amount does not match the server order total.')
  }

  if (
    rzpPayment.status === 'authorized' &&
    typeof razorpay.payments.capture === 'function'
  ) {
    rzpPayment = await razorpay.payments.capture(
      razorpayPaymentId,
      expectedPaise,
      'INR'
    )
  }

  if (!['captured', 'authorized'].includes(rzpPayment.status)) {
    order.paymentStatus = 'Failed'
    order.failedAt = new Date()
    order.failureReason = rzpPayment.error_description || `Razorpay status: ${rzpPayment.status}`
    await order.save()
    throw new ApiError(
      400,
      `Payment is not completed (status: ${rzpPayment.status}). Order remains unpaid.`
    )
  }

  await finalizeOrderInventoryAndCart(order)

  order.paymentStatus = 'Paid'
  order.paymentVerified = true
  order.razorpayPaymentId = razorpayPaymentId
  order.razorpaySignature = razorpaySignature
  order.paidAt = new Date()
  order.failedAt = undefined
  order.failureReason = undefined
  if (rzpPayment.method) {
    order.paymentMethod = `Online (${String(rzpPayment.method).toUpperCase()})`
  }
  order.status = 'Confirmed'
  order.statusHistory.push({
    status: 'Confirmed',
    note: `Online payment verified via Razorpay (${razorpayPaymentId})`,
  })

  await order.save()

  res.json({
    success: true,
    message: `Payment verified and order ${order.orderId} confirmed!`,
    order,
  })
})

/**
 * POST /api/payment/fail
 * Records a payment failure or cancelled modal attempt without clearing the customer's cart.
 */
export const markRazorpayPaymentFailed = asyncHandler(async (req, res) => {
  const { orderId, razorpay_order_id, reason } = req.body

  let order = null
  if (orderId) {
    order = await findOrderByIdentifier(orderId)
  } else if (razorpay_order_id) {
    order = await Order.findOne({ razorpayOrderId: String(razorpay_order_id).trim() })
  }

  if (!order) {
    throw new ApiError(404, 'Order not found.')
  }

  if (order.user?.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'You are not authorized to update this order.')
  }

  if (order.paymentVerified && order.paymentStatus === 'Paid') {
    throw new ApiError(409, 'Paid orders cannot be marked as failed.')
  }

  order.paymentStatus = 'Failed'
  order.failedAt = new Date()
  order.failureReason = String(reason || 'Payment cancelled or failed at checkout').trim()
  await order.save()

  res.json({
    success: true,
    message: 'Payment failure recorded. Your cart items have been preserved so you can retry.',
    order,
  })
})

/**
 * POST /api/payment/webhook
 * Handles asynchronous Razorpay webhooks (`payment.captured`, `order.paid`, `payment.failed`).
 * Must be mounted with `express.raw({ type: 'application/json' })` BEFORE `express.json()`.
 */
export const handleRazorpayWebhook = asyncHandler(async (req, res) => {
  const overrideWebhookSecret = req.app?.get?.('razorpayWebhookSecretOverride')
  if (!overrideWebhookSecret && !isRazorpayWebhookConfigured()) {
    throw new ApiError(503, 'Razorpay webhook secret is not configured.')
  }

  const webhookSecret = overrideWebhookSecret || getRazorpayConfig().webhookSecret
  const signature = req.headers['x-razorpay-signature']
  const rawBody = Buffer.isBuffer(req.body)
    ? req.body
    : Buffer.from(typeof req.body === 'string' ? req.body : JSON.stringify(req.body || {}))

  if (!signature) {
    throw new ApiError(400, 'Missing x-razorpay-signature header.')
  }

  const expectedSignature = crypto
    .createHmac('sha256', webhookSecret)
    .update(rawBody)
    .digest('hex')

  if (!safeCompareHex(expectedSignature, signature)) {
    throw new ApiError(400, 'Invalid Razorpay webhook signature.')
  }

  let payload
  try {
    payload = JSON.parse(rawBody.toString('utf8'))
  } catch {
    throw new ApiError(400, 'Malformed webhook JSON payload.')
  }

  const eventName = payload?.event || ''
  const paymentEntity = payload?.payload?.payment?.entity || null
  const orderEntity = payload?.payload?.order?.entity || null
  const razorpayOrderId = paymentEntity?.order_id || orderEntity?.id || ''
  const razorpayPaymentId = paymentEntity?.id || ''

  if (!razorpayOrderId) {
    return res.status(200).json({ success: true, ignored: true })
  }

  const order = await Order.findOne({ razorpayOrderId })
  if (!order) {
    return res.status(200).json({ success: true, ignored: true, reason: 'Order not found' })
  }

  const alreadyProcessedEvent = order.webhookEvents?.some(
    (entry) => entry.event === eventName && entry.paymentId === razorpayPaymentId
  )
  if (alreadyProcessedEvent) {
    return res.status(200).json({ success: true, duplicate: true })
  }

  if (eventName === 'payment.captured' || eventName === 'order.paid') {
    const expectedPaise = Math.round(order.total * 100)
    const eventAmount = Number(paymentEntity?.amount || orderEntity?.amount_paid || expectedPaise)
    const eventCurrency = String(paymentEntity?.currency || orderEntity?.currency || 'INR').toUpperCase()

    if (eventAmount !== expectedPaise || eventCurrency !== 'INR') {
      throw new ApiError(400, 'Webhook amount or currency mismatch.')
    }

    if (!order.paymentVerified || order.paymentStatus !== 'Paid') {
      await finalizeOrderInventoryAndCart(order)
      order.paymentStatus = 'Paid'
      order.paymentVerified = true
      if (razorpayPaymentId) {
        order.razorpayPaymentId = razorpayPaymentId
      }
      order.paidAt = new Date()
      order.failedAt = undefined
      order.failureReason = undefined
      if (paymentEntity?.method) {
        order.paymentMethod = `Online (${String(paymentEntity.method).toUpperCase()})`
      }
      order.status = 'Confirmed'
      order.statusHistory.push({
        status: 'Confirmed',
        note: `Online payment confirmed via Razorpay webhook (${razorpayPaymentId || eventName})`,
      })
    }
  } else if (eventName === 'payment.failed') {
    if (!order.paymentVerified && order.paymentStatus !== 'Paid') {
      order.paymentStatus = 'Failed'
      order.failedAt = new Date()
      order.failureReason =
        paymentEntity?.error_description || paymentEntity?.error_reason || 'Webhook: payment failed'
    }
  }

  order.webhookEvents.push({
    event: eventName,
    paymentId: razorpayPaymentId,
    receivedAt: new Date(),
  })
  await order.save()

  res.status(200).json({ success: true, received: true })
})
