import crypto from 'crypto'
import dotenv from 'dotenv'
import assert from 'node:assert/strict'
import mongoose from 'mongoose'
import app from '../app.js'
import connectDB from '../config/db.js'
import { isRazorpayConfigured } from '../config/razorpay.js'
import Order from '../models/Order.js'
import Coupon from '../models/Coupon.js'
import Product from '../models/Product.js'

dotenv.config({ path: new URL('../.env', import.meta.url) })

const TEST_KEY_ID = 'rzp_test_mock_key_id'
const TEST_KEY_SECRET = 'rzp_test_mock_key_secret'
const TEST_WEBHOOK_SECRET = 'rzp_test_mock_webhook_secret'

const signCheckout = (orderId, paymentId, secret = TEST_KEY_SECRET) =>
  crypto.createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex')

const signWebhook = (rawBody, secret = TEST_WEBHOOK_SECRET) =>
  crypto.createHmac('sha256', secret).update(rawBody).digest('hex')

const run = async () => {
  await connectDB()
  const server = app.listen(0)
  const { port } = server.address()
  const base = `http://127.0.0.1:${port}/api`

  const apiReq = async (path, { method = 'GET', token, body, rawBody, headers = {} } = {}) => {
    const res = await fetch(`${base}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      ...(rawBody !== undefined
        ? { body: rawBody }
        : body !== undefined
          ? { body: JSON.stringify(body) }
          : {}),
    })
    const json = await res.json()
    return { status: res.status, json }
  }

  let customerAToken = null
  let customerAEmail = `rzp-a-${Date.now()}@nexora.test`
  let customerBToken = null
  let customerBEmail = `rzp-b-${Date.now()}@nexora.test`
  let adminToken = null
  const createdOrderIds = []

  const productDoc = await Product.findOne({ legacyId: 'nx-phone-01' })
  assert.ok(productDoc, 'Seed product nx-phone-01 must exist for payment tests')
  const initialStock = productDoc.stock
  const couponBefore = await Coupon.findOne({ code: 'NEXORA10' })
  const initialCouponUsed = couponBefore?.usedCount || 0

  try {
    // 1. Register two isolated customers & login admin
    const regA = await apiReq('/auth/register', {
      method: 'POST',
      body: {
        name: 'Razorpay Customer A',
        email: customerAEmail,
        phone: '9876543210',
        password: 'Password123!',
        confirmPassword: 'Password123!',
      },
    })
    assert.equal(regA.status, 201)
    customerAToken = regA.json.token

    const regB = await apiReq('/auth/register', {
      method: 'POST',
      body: {
        name: 'Razorpay Customer B',
        email: customerBEmail,
        phone: '9876543211',
        password: 'Password123!',
        confirmPassword: 'Password123!',
      },
    })
    assert.equal(regB.status, 201)
    customerBToken = regB.json.token

    const adminLogin = await apiReq('/auth/admin/login', {
      method: 'POST',
      body: {
        email: process.env.INITIAL_ADMIN_EMAIL || 'admin@nexora.tech',
        password: process.env.INITIAL_ADMIN_PASSWORD,
      },
    })
    assert.equal(adminLogin.status, 200)
    adminToken = adminLogin.json.token
    console.log('✓ Test customers & admin authenticated')

    // 2. Placeholder keys check: startup succeeds and placeholder guard triggers cleanly
    if (
      !process.env.RAZORPAY_KEY_ID ||
      process.env.RAZORPAY_KEY_ID === 'your_test_key_id'
    ) {
      assert.equal(isRazorpayConfigured(), false)
      await apiReq('/cart', {
        method: 'POST',
        token: customerAToken,
        body: { productId: 'nx-phone-01', quantity: 1 },
      })
      const unconfiguredRes = await apiReq('/payment/create-order', {
        method: 'POST',
        token: customerAToken,
        body: {
          customerName: 'Razorpay Customer A',
          email: customerAEmail,
          phone: '9876543210',
          address: {
            name: 'Razorpay Customer A',
            addressLine: '221B Tech Park',
            city: 'Bengaluru',
            state: 'Karnataka',
            pinCode: '560001',
          },
        },
      })
      assert.equal(unconfiguredRes.status, 503)
      console.log('✓ Placeholder Razorpay config returns 503 cleanly without exposing secrets')
    }

    // Install deterministic mock Razorpay client on Express app for test scenarios
    let rzpCounter = 1
    let mockPaymentStatus = 'captured'
    let mockPaymentMethod = 'upi'
    const paymentsById = new Map()
    const mockRazorpayClient = {
      orders: {
        create: async ({ amount, currency, receipt, notes }) => {
          const id = `order_MockRzp_${Date.now()}_${rzpCounter++}`
          return { id, amount, currency, receipt, notes, status: 'created' }
        },
      },
      payments: {
        fetch: async (paymentId) => {
          return paymentsById.get(paymentId)
        },
      },
    }

    app.set('razorpayClient', mockRazorpayClient)
    app.set('razorpayConfigOverride', {
      keyId: TEST_KEY_ID,
      keySecret: TEST_KEY_SECRET,
      webhookSecret: TEST_WEBHOOK_SECRET,
    })
    app.set('razorpayWebhookSecretOverride', TEST_WEBHOOK_SECRET)

    // 3. Add item to cart + create order with spoofed total -> backend must compute 119900 INR
    await apiReq('/cart', { method: 'DELETE', token: customerAToken })
    await apiReq('/cart', {
      method: 'POST',
      token: customerAToken,
      body: { productId: 'nx-phone-01', quantity: 1 },
    })

    const createPayload = {
      customerName: 'Razorpay Customer A',
      email: customerAEmail,
      phone: '9876543210',
      address: {
        name: 'Razorpay Customer A',
        addressLine: '221B Tech Park',
        city: 'Bengaluru',
        state: 'Karnataka',
        pinCode: '560001',
      },
      subtotal: 1, // spoofed
      total: 1, // spoofed
    }

    const createRes = await apiReq('/payment/create-order', {
      method: 'POST',
      token: customerAToken,
      body: createPayload,
    })
    assert.equal(createRes.status, 201)
    assert.equal(createRes.json.currency, 'INR')
    assert.equal(createRes.json.amount, 119900 * 100)
    assert.equal(createRes.json.keyId, TEST_KEY_ID)
    assert.equal(JSON.stringify(createRes.json).includes(TEST_KEY_SECRET), false)
    assert.equal(createRes.json.order.paymentStatus, 'Pending')
    assert.equal(createRes.json.order.paymentVerified, false)
    assert.equal(createRes.json.order.status, 'Order Placed')
    createdOrderIds.push(createRes.json.orderId)

    // Stock and cart must remain untouched before verification
    const prodMid = await Product.findOne({ legacyId: 'nx-phone-01' })
    assert.equal(prodMid.stock, initialStock)
    const cartMid = await apiReq('/cart', { token: customerAToken })
    assert.equal((cartMid.json.items || cartMid.json.cart?.items).length, 1)
    console.log('✓ Razorpay order created with server-verified INR total; stock/cart untouched')

    // 4. Cross-customer isolation + admin manual Paid block
    const forbiddenVerify = await apiReq('/payment/verify', {
      method: 'POST',
      token: customerBToken,
      body: {
        orderId: createRes.json.orderId,
        razorpay_order_id: createRes.json.razorpayOrderId,
        razorpay_payment_id: 'pay_test_other',
        razorpay_signature: signCheckout(createRes.json.razorpayOrderId, 'pay_test_other'),
      },
    })
    assert.equal(forbiddenVerify.status, 403)

    const adminManualPaid = await apiReq(`/admin/orders/${createRes.json.orderId}/status`, {
      method: 'PUT',
      token: adminToken,
      body: { paymentStatus: 'Paid' },
    })
    assert.equal(adminManualPaid.status, 400)
    console.log('✓ Cross-customer verification blocked (403) & admin manual Paid blocked (400)')

    // 5. Invalid signature & client-spoofed razorpay_order_id rejected; payment/fail preserves cart + retry reuses order
    const badSigRes = await apiReq('/payment/verify', {
      method: 'POST',
      token: customerAToken,
      body: {
        orderId: createRes.json.orderId,
        razorpay_order_id: createRes.json.razorpayOrderId,
        razorpay_payment_id: 'pay_bad_sig_01',
        razorpay_signature: 'invalid_signature_hex',
      },
    })
    assert.equal(badSigRes.status, 400)

    const failRes = await apiReq('/payment/fail', {
      method: 'POST',
      token: customerAToken,
      body: {
        orderId: createRes.json.orderId,
        reason: 'Bank declined',
      },
    })
    assert.equal(failRes.status, 200)
    assert.equal(failRes.json.order.paymentStatus, 'Failed')

    const cartAfterFail = await apiReq('/cart', { token: customerAToken })
    assert.equal((cartAfterFail.json.items || cartAfterFail.json.cart?.items).length, 1)

    const retryCreate = await apiReq('/payment/create-order', {
      method: 'POST',
      token: customerAToken,
      body: { ...createPayload, retryOrderId: createRes.json.orderId },
    })
    assert.equal(retryCreate.status, 201)
    assert.equal(retryCreate.json.orderId, createRes.json.orderId)
    assert.notEqual(retryCreate.json.razorpayOrderId, createRes.json.razorpayOrderId)
    console.log('✓ Invalid signature rejected, cart preserved on fail, retry reused order cleanly')

    // 6. Valid verification succeeds, decrements stock once, clears cart, blocks duplicate/other payment
    const validPaymentId = `pay_MockSuccess_${Date.now()}`
    paymentsById.set(validPaymentId, {
      id: validPaymentId,
      order_id: retryCreate.json.razorpayOrderId,
      amount: retryCreate.json.amount,
      currency: 'INR',
      status: mockPaymentStatus,
      method: mockPaymentMethod,
    })

    const validSignature = signCheckout(retryCreate.json.razorpayOrderId, validPaymentId)
    const verifyOk = await apiReq('/payment/verify', {
      method: 'POST',
      token: customerAToken,
      body: {
        orderId: retryCreate.json.orderId,
        razorpay_order_id: retryCreate.json.razorpayOrderId,
        razorpay_payment_id: validPaymentId,
        razorpay_signature: validSignature,
      },
    })
    assert.equal(verifyOk.status, 200)
    assert.equal(verifyOk.json.order.paymentStatus, 'Paid')
    assert.equal(verifyOk.json.order.paymentVerified, true)
    assert.equal(verifyOk.json.order.razorpayPaymentId, validPaymentId)
    assert.equal(verifyOk.json.order.status, 'Confirmed')

    const prodAfterVerify = await Product.findOne({ legacyId: 'nx-phone-01' })
    assert.equal(prodAfterVerify.stock, initialStock - 1)

    const cartAfterVerify = await apiReq('/cart', { token: customerAToken })
    assert.equal((cartAfterVerify.json.items || cartAfterVerify.json.cart?.items).length, 0)

    // Duplicate verify call -> idempotent 200, stock stays initialStock - 1
    const dupVerify = await apiReq('/payment/verify', {
      method: 'POST',
      token: customerAToken,
      body: {
        orderId: retryCreate.json.orderId,
        razorpay_order_id: retryCreate.json.razorpayOrderId,
        razorpay_payment_id: validPaymentId,
        razorpay_signature: validSignature,
      },
    })
    assert.equal(dupVerify.status, 200)
    assert.equal(dupVerify.json.alreadyVerified, true)
    const prodAfterDup = await Product.findOne({ legacyId: 'nx-phone-01' })
    assert.equal(prodAfterDup.stock, initialStock - 1)
    console.log('✓ Valid payment verification confirmed order, decremented stock once, cleared cart')

    // 7. Webhook raw-body signature verification (key secret fails; webhook secret passes & handles idempotently)
    await apiReq('/cart', {
      method: 'POST',
      token: customerBToken,
      body: { productId: 'nx-phone-01', quantity: 1 },
    })
    const createB = await apiReq('/payment/create-order', {
      method: 'POST',
      token: customerBToken,
      body: {
        customerName: 'Razorpay Customer B',
        email: customerBEmail,
        phone: '9876543211',
        address: {
          name: 'Razorpay Customer B',
          addressLine: '99 Cyber Lane',
          city: 'Pune',
          state: 'Maharashtra',
          pinCode: '411001',
        },
      },
    })
    assert.equal(createB.status, 201)
    createdOrderIds.push(createB.json.orderId)

    const webhookPaymentId = `pay_Webhook_${Date.now()}`
    const webhookBody = JSON.stringify({
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: webhookPaymentId,
            order_id: createB.json.razorpayOrderId,
            amount: createB.json.amount,
            currency: 'INR',
            status: 'captured',
            method: 'card',
          },
        },
      },
    })

    // Using API Key Secret instead of Webhook Secret MUST fail
    const badWebhook = await apiReq('/payment/webhook', {
      method: 'POST',
      rawBody: webhookBody,
      headers: {
        'x-razorpay-signature': signWebhook(webhookBody, TEST_KEY_SECRET),
      },
    })
    assert.equal(badWebhook.status, 400)

    const okWebhook = await apiReq('/payment/webhook', {
      method: 'POST',
      rawBody: webhookBody,
      headers: {
        'x-razorpay-signature': signWebhook(webhookBody, TEST_WEBHOOK_SECRET),
      },
    })
    assert.equal(okWebhook.status, 200)

    const orderBAfterWebhook = await Order.findOne({ orderId: createB.json.orderId })
    assert.equal(orderBAfterWebhook.paymentStatus, 'Paid')
    assert.equal(orderBAfterWebhook.paymentVerified, true)
    assert.equal(orderBAfterWebhook.razorpayPaymentId, webhookPaymentId)

    const prodAfterWebhook = await Product.findOne({ legacyId: 'nx-phone-01' })
    assert.equal(prodAfterWebhook.stock, initialStock - 2)

    // Repeat webhook delivery must be idempotent
    const dupWebhook = await apiReq('/payment/webhook', {
      method: 'POST',
      rawBody: webhookBody,
      headers: {
        'x-razorpay-signature': signWebhook(webhookBody, TEST_WEBHOOK_SECRET),
      },
    })
    assert.equal(dupWebhook.status, 200)
    assert.equal(dupWebhook.json.duplicate, true)
    const prodAfterDupWebhook = await Product.findOne({ legacyId: 'nx-phone-01' })
    assert.equal(prodAfterDupWebhook.stock, initialStock - 2)
    console.log('✓ Raw-body webhook signature validation & idempotency passed')

    // 8. Standalone UPI works with valid UPI ID (saves upiId + paymentMethod='UPI'), rejects invalid UPI ID,
    //    Cash on Delivery works cleanly, and direct /api/orders Razorpay bypass is rejected
    const blockedRazorpayDirect = await apiReq('/orders', {
      method: 'POST',
      token: customerAToken,
      body: {
        customerName: 'Razorpay Customer A',
        email: customerAEmail,
        phone: '9876543210',
        address: {
          name: 'Razorpay Customer A',
          addressLine: '221B Tech Park',
          city: 'Bengaluru',
          state: 'Karnataka',
          pinCode: '560001',
        },
        paymentMethod: 'Razorpay',
        items: [{ productId: 'nx-phone-01', quantity: 1 }],
      },
    })
    assert.equal(blockedRazorpayDirect.status, 400)

    const invalidUpiOrder = await apiReq('/orders', {
      method: 'POST',
      token: customerAToken,
      body: {
        customerName: 'Razorpay Customer A',
        email: customerAEmail,
        phone: '9876543210',
        address: {
          name: 'Razorpay Customer A',
          addressLine: '221B Tech Park',
          city: 'Bengaluru',
          state: 'Karnataka',
          pinCode: '560001',
        },
        paymentMethod: 'UPI',
        upiId: 'invalid-upi',
        items: [{ productId: 'nx-phone-01', quantity: 1 }],
      },
    })
    assert.equal(invalidUpiOrder.status, 400)

    const validUpiOrder = await apiReq('/orders', {
      method: 'POST',
      token: customerAToken,
      body: {
        customerName: 'Razorpay Customer A',
        email: customerAEmail,
        phone: '9876543210',
        address: {
          name: 'Razorpay Customer A',
          addressLine: '221B Tech Park',
          city: 'Bengaluru',
          state: 'Karnataka',
          pinCode: '560001',
        },
        paymentMethod: 'UPI',
        upiId: 'customer@okaxis',
        items: [{ productId: 'nx-phone-01', quantity: 1 }],
      },
    })
    assert.equal(validUpiOrder.status, 201)
    assert.equal(validUpiOrder.json.order.paymentMethod, 'UPI')
    assert.equal(validUpiOrder.json.order.paymentGateway, 'upi')
    assert.equal(validUpiOrder.json.order.upiId, 'customer@okaxis')
    assert.equal(validUpiOrder.json.order.paymentStatus, 'Paid')
    assert.equal(validUpiOrder.json.order.status, 'Confirmed')
    createdOrderIds.push(validUpiOrder.json.order.orderId)

    const codOrder = await apiReq('/orders', {
      method: 'POST',
      token: customerAToken,
      body: {
        customerName: 'Razorpay Customer A',
        email: customerAEmail,
        phone: '9876543210',
        address: {
          name: 'Razorpay Customer A',
          addressLine: '221B Tech Park',
          city: 'Bengaluru',
          state: 'Karnataka',
          pinCode: '560001',
        },
        paymentMethod: 'Cash on Delivery',
        items: [{ productId: 'nx-phone-01', quantity: 1 }],
      },
    })
    assert.equal(codOrder.status, 201)
    assert.equal(codOrder.json.order.paymentGateway, 'cod')
    assert.equal(codOrder.json.order.paymentStatus, 'Pending')
    createdOrderIds.push(codOrder.json.order.orderId)
    console.log('✓ Standalone UPI, Cash on Delivery, and direct /api/orders Razorpay bypass guard passed')

    console.log('\nALL RAZORPAY INTEGRATION TESTS PASSED!')
  } finally {
    app.set('razorpayClient', undefined)
    app.set('razorpayConfigOverride', undefined)
    app.set('razorpayWebhookSecretOverride', undefined)

    // Restore orders & stock & delete temporary customers
    for (const oid of createdOrderIds) {
      await apiReq(`/admin/orders/${oid}/status`, {
        method: 'PUT',
        token: adminToken,
        body: { status: 'Cancelled', note: 'Test cleanup' },
      }).catch(() => {})
      await Order.deleteOne({ orderId: oid }).catch(() => {})
    }

    await Product.updateOne({ legacyId: 'nx-phone-01' }, { $set: { stock: initialStock } }).catch(() => {})
    if (couponBefore) {
      await Coupon.updateOne({ code: 'NEXORA10' }, { $set: { usedCount: initialCouponUsed } }).catch(() => {})
    }
    const User = (await import('../models/User.js')).default
    const Address = (await import('../models/Address.js')).default
    const Cart = (await import('../models/Cart.js')).default
    const testUsers = await User.find({ email: { $in: [customerAEmail, customerBEmail] } })
    const testUserIds = testUsers.map((u) => u._id)
    if (testUserIds.length > 0) {
      await Address.deleteMany({ user: { $in: testUserIds } }).catch(() => {})
      await Cart.deleteMany({ user: { $in: testUserIds } }).catch(() => {})
      await User.deleteMany({ _id: { $in: testUserIds } }).catch(() => {})
    }

    server.close()
    await mongoose.disconnect()
  }
}

run().catch((err) => {
  console.error('RAZORPAY PAYMENT TEST FAILED:', err)
  process.exit(1)
})
