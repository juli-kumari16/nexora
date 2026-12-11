import dotenv from 'dotenv'
import assert from 'node:assert/strict'
import mongoose from 'mongoose'
import app from '../app.js'
import connectDB from '../config/db.js'

dotenv.config({ path: new URL('../.env', import.meta.url) })

const run = async () => {
  await connectDB()
  const server = app.listen(0)
  const { port } = server.address()
  const base = `http://127.0.0.1:${port}/api`

  const req = async (path, { method = 'GET', token, cookie, body } = {}) => {
    const res = await fetch(`${base}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(cookie ? { Cookie: cookie } : {}),
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    })
    const json = await res.json()
    return { status: res.status, json, setCookie: res.headers.get('set-cookie') }
  }

  let testUserToken = null
  let adminToken = null
  let createdProductId = null
  let createdOrderId = null
  let createdReviewId = null

  try {
    // 1. Health
    const h = await req('/health')
    assert.equal(h.status, 200)
    assert.deepEqual(h.json, {
      success: true,
      server: 'running',
      database: 'connected',
    })
    console.log('✓ GET /api/health connected cleanly:', h.json)

    // 2. Register validation, role escalation block, duplicate check & HttpOnly cookie login
    const uniqueEmail = `test_${Date.now()}@nexora.tech`
    const roleHackReg = await req('/auth/register', {
      method: 'POST',
      body: {
        name: 'Hacker',
        email: `hack_${Date.now()}@nexora.tech`,
        phone: '9876543210',
        password: 'Password123',
        role: 'admin',
      },
    })
    assert.equal(roleHackReg.status, 403)

    const reg = await req('/auth/register', {
      method: 'POST',
      body: {
        name: 'QA Buyer',
        email: uniqueEmail,
        password: 'Password123',
        confirmPassword: 'Password123',
        phone: '9876543210',
      },
    })
    assert.equal(reg.status, 201)
    assert.ok(reg.json.token)
    assert.ok(reg.setCookie?.includes('nexora_customer_token='))
    assert.ok(reg.setCookie?.includes('HttpOnly'))
    assert.equal(reg.json.user.role, 'customer')
    assert.equal(reg.json.user.password, undefined)
    testUserToken = reg.json.token
    const testUserCookie = reg.setCookie.split(';')[0]

    const dup = await req('/auth/register', {
      method: 'POST',
      body: { name: 'QA Buyer', email: uniqueEmail, phone: '9876543210', password: 'Password123' },
    })
    assert.equal(dup.status, 409)

    // Unregistered login & wrong password rejections
    const unregLogin = await req('/auth/login', {
      method: 'POST',
      body: { email: `nobody_${Date.now()}@nexora.tech`, password: 'Password123' },
    })
    assert.equal(unregLogin.status, 401)

    const wrongPwd = await req('/auth/login', {
      method: 'POST',
      body: { email: uniqueEmail, password: 'WrongPassword99' },
    })
    assert.equal(wrongPwd.status, 401)

    // Profile, cookie-only auth & Role protection
    const unauth = await req('/auth/me')
    assert.equal(unauth.status, 401)
    const meCookie = await req('/auth/me', { cookie: testUserCookie })
    assert.equal(meCookie.status, 200)
    assert.equal(meCookie.json.user.email, uniqueEmail)

    const profBlock = await req('/auth/profile', {
      method: 'PUT',
      cookie: testUserCookie,
      body: { name: 'QA Updated', role: 'admin' },
    })
    assert.equal(profBlock.status, 403)

    const prof = await req('/auth/profile', {
      method: 'PUT',
      cookie: testUserCookie,
      body: { name: 'QA Updated' },
    })
    assert.equal(prof.status, 200)
    assert.equal(prof.json.user.role, 'customer')

    const pw = await req('/auth/password', {
      method: 'PUT',
      token: testUserToken,
      body: { currentPassword: 'Password123', newPassword: 'NewPassword123' },
    })
    assert.equal(pw.status, 200)

    const relogin = await req('/auth/login', {
      method: 'POST',
      body: { email: uniqueEmail, password: 'NewPassword123' },
    })
    assert.equal(relogin.status, 200)

    // Customer cannot log in via separate Admin login endpoint
    const custOnAdmin = await req('/auth/admin/login', {
      method: 'POST',
      body: { email: uniqueEmail, password: 'NewPassword123' },
    })
    assert.equal(custOnAdmin.status, 403)
    console.log('✓ Auth endpoints (register/login/cookie/profile/password/role guard) passed')

    // Separate Admin Create Account (/auth/admin/register) + Invite Key guard
    const uniqueAdminEmail = `qa_admin_${Date.now()}@nexora.tech`
    const badAdminReg = await req('/auth/admin/register', {
      method: 'POST',
      body: {
        name: 'Bad Admin',
        email: uniqueAdminEmail,
        phone: '9876543211',
        password: 'AdminPassword123',
        confirmPassword: 'AdminPassword123',
        adminKey: 'WRONG_KEY',
      },
    })
    assert.equal(badAdminReg.status, 403)

    const goodAdminReg = await req('/auth/admin/register', {
      method: 'POST',
      body: {
        name: 'QA Store Admin',
        email: uniqueAdminEmail,
        phone: '9876543211',
        password: 'AdminPassword123',
        confirmPassword: 'AdminPassword123',
        adminKey: process.env.ADMIN_REGISTRATION_KEY,
      },
    })
    assert.equal(goodAdminReg.status, 201)
    assert.equal(goodAdminReg.json.user.role, 'admin')
    assert.ok(goodAdminReg.setCookie?.includes('nexora_admin_token='))

    const dupAdminReg = await req('/auth/admin/register', {
      method: 'POST',
      body: {
        name: 'QA Store Admin',
        email: uniqueAdminEmail,
        phone: '9876543211',
        password: 'AdminPassword123',
        confirmPassword: 'AdminPassword123',
        adminKey: process.env.ADMIN_REGISTRATION_KEY,
      },
    })
    assert.equal(dupAdminReg.status, 409)

    // Admin login separated from customer login
    const adminOnCustomer = await req('/auth/login', {
      method: 'POST',
      body: {
        email: process.env.INITIAL_ADMIN_EMAIL || 'admin@nexora.tech',
        password: process.env.INITIAL_ADMIN_PASSWORD,
      },
    })
    assert.equal(adminOnCustomer.status, 403)

    const adminLogin = await req('/auth/admin/login', {
      method: 'POST',
      body: {
        email: process.env.INITIAL_ADMIN_EMAIL || 'admin@nexora.tech',
        password: process.env.INITIAL_ADMIN_PASSWORD,
      },
    })
    assert.equal(adminLogin.status, 200)
    assert.equal(adminLogin.json.user.role, 'admin')
    assert.ok(adminLogin.setCookie?.includes('nexora_admin_token='))
    assert.ok(adminLogin.setCookie?.includes('HttpOnly'))
    adminToken = adminLogin.json.token
    const adminCookie = adminLogin.setCookie.split(';')[0]

    // Strict User <-> Admin cookie isolation checks
    const custCookieOnAdminMe = await req('/auth/admin/me', { cookie: testUserCookie })
    assert.equal(custCookieOnAdminMe.status, 401)
    const admCookieOnCustMe = await req('/auth/me', { cookie: adminCookie })
    assert.equal(admCookieOnCustMe.status, 401)
    const dualCustMe = await req('/auth/me', { cookie: `${testUserCookie}; ${adminCookie}` })
    assert.equal(dualCustMe.status, 200)
    assert.equal(dualCustMe.json.user.email, uniqueEmail)
    const dualAdminMe = await req('/auth/admin/me', { cookie: `${testUserCookie}; ${adminCookie}` })
    assert.equal(dualAdminMe.status, 200)
    assert.equal(dualAdminMe.json.user.role, 'admin')

    // 3. Products query + role check + CRUD
    const prods = await req('/products?category=smartphones&sort=price-desc&limit=5')
    assert.equal(prods.status, 200)
    assert.ok(prods.json.products.length > 0)

    const single = await req('/products/nx-phone-01')
    assert.equal(single.status, 200)
    assert.equal(single.json.product.colors.length, 3)

    const custCreateProd = await req('/products', {
      method: 'POST',
      token: testUserToken,
      body: { name: 'Hack Phone', brand: 'Apple', category: 'smartphones', price: 1 },
    })
    assert.equal(custCreateProd.status, 403)

    const admCreateProd = await req('/products', {
      method: 'POST',
      token: adminToken,
      body: { name: 'Temp Test Tablet', brand: 'Apple', category: 'tablets', price: 45000, stock: 5 },
    })
    assert.equal(admCreateProd.status, 201)
    createdProductId = admCreateProd.json.product.id

    const admUpdProd = await req(`/products/${createdProductId}`, {
      method: 'PUT',
      token: adminToken,
      body: { price: 42000 },
    })
    assert.equal(admUpdProd.status, 200)
    assert.equal(admUpdProd.json.product.price, 42000)

    const admDelProd = await req(`/products/${createdProductId}`, {
      method: 'DELETE',
      token: adminToken,
    })
    assert.equal(admDelProd.status, 200)
    createdProductId = null
    console.log('✓ Products query/filter/sort & Admin CRUD passed')

    // 4. Cart + Wishlist + Coupon
    const addCart = await req('/cart', {
      method: 'POST',
      token: testUserToken,
      body: { productId: 'nx-phone-01', color: 'Desert Titanium', variant: '256GB', quantity: 1 },
    })
    assert.equal(addCart.status, 200)
    assert.equal(addCart.json.items[0].color, 'Desert Titanium')
    assert.equal(addCart.json.items[0].image, 'iphone16ProDesertTitanium')
    assert.equal(addCart.json.subtotal, 119900)

    const applyCoup = await req('/coupons/apply', {
      method: 'POST',
      token: testUserToken,
      body: { code: 'NEXORA10' },
    })
    assert.equal(applyCoup.status, 200)
    assert.equal(applyCoup.json.discount, 11990)

    const addWish = await req('/wishlist', {
      method: 'POST',
      token: testUserToken,
      body: { productId: 'nx-phone-02' },
    })
    assert.equal(addWish.status, 200)
    assert.ok(addWish.json.productIds.includes('nx-phone-02'))

    const rmWish = await req('/wishlist/nx-phone-02', {
      method: 'DELETE',
      token: testUserToken,
    })
    assert.equal(rmWish.status, 200)
    console.log('✓ Cart, Wishlist & Coupons passed')

    // 5. Order creation (price integrity verified) + Track + Cancel + Stock restore
    const prodBefore = await req('/products/nx-phone-01')
    const stockBefore = prodBefore.json.product.stock

    const orderRes = await req('/orders', {
      method: 'POST',
      token: testUserToken,
      body: {
        customerName: 'QA Updated',
        email: uniqueEmail,
        phone: '9876543210',
        address: {
          name: 'QA Updated',
          addressLine: '123 Test Ave',
          city: 'Mumbai',
          state: 'Maharashtra',
          pinCode: '400001',
        },
        paymentMethod: 'Cash on Delivery',
        couponCode: 'NEXORA10',
        subtotal: 1, // Attempt spoof - backend MUST ignore
        total: 1,    // Attempt spoof - backend MUST ignore
      },
    })
    assert.equal(orderRes.status, 201)
    assert.equal(orderRes.json.order.subtotal, 119900)
    assert.equal(orderRes.json.order.discount, 11990)
    assert.equal(orderRes.json.order.total, 107910)
    createdOrderId = orderRes.json.order.id

    const prodAfterOrder = await req('/products/nx-phone-01')
    assert.equal(prodAfterOrder.json.product.stock, stockBefore - 1)

    const track = await req(`/orders/track/${createdOrderId}`)
    assert.equal(track.status, 200)
    assert.equal(track.json.order.orderId, createdOrderId)

    const cancel = await req(`/orders/${createdOrderId}/cancel`, {
      method: 'PUT',
      token: testUserToken,
      body: { reason: 'Integration test cleanup' },
    })
    assert.equal(cancel.status, 200)
    assert.equal(cancel.json.order.status, 'Cancelled')

    const prodAfterCancel = await req('/products/nx-phone-01')
    assert.equal(prodAfterCancel.json.product.stock, stockBefore)
    console.log('✓ Order server pricing, tracking, cancellation & stock restoration passed')

    // 6. Reviews & Admin Stats
    const rev = await req('/reviews', {
      method: 'POST',
      token: testUserToken,
      body: { productId: 'nx-phone-01', rating: 5, comment: 'Excellent QA integration verification!' },
    })
    assert.equal(rev.status, 201)
    createdReviewId = rev.json.review.id

    const delRev = await req(`/reviews/${createdReviewId}`, {
      method: 'DELETE',
      token: testUserToken,
    })
    assert.equal(delRev.status, 200)

    const unauthStats = await req('/admin/stats')
    assert.equal(unauthStats.status, 401)
    const custStats = await req('/admin/stats', { token: testUserToken })
    assert.equal(custStats.status, 403)
    const admStats = await req('/admin/stats', { token: adminToken })
    assert.equal(admStats.status, 200)
    assert.ok(admStats.json.stats.totalProducts >= 46)
    assert.ok(Array.isArray(admStats.json.salesAnalytics?.monthlySales))
    const admOrder = await req(`/admin/orders/${createdOrderId}`, { token: adminToken })
    assert.equal(admOrder.status, 200)
    console.log('✓ Reviews & Admin Dashboard Stats + Order Details authorization passed')

    // 7. Live Chat Support (AI + Human Handoff + Admin Reply)
    const chatSessionId = `qa_chat_${Date.now()}`
    const chatInit = await req(`/chat/session?sessionId=${chatSessionId}`, { token: testUserToken })
    assert.equal(chatInit.status, 200)
    assert.equal(chatInit.json.chat.mode, 'ai')

    const aiMsg = await req('/chat/message', {
      method: 'POST',
      token: testUserToken,
      body: { sessionId: chatSessionId, message: 'Show me active promo codes' },
    })
    assert.equal(aiMsg.status, 200)
    assert.equal(aiMsg.json.chat.messages.at(-1).sender, 'ai')
    assert.ok(aiMsg.json.chat.messages.at(-1).text.includes('NEXORA10'))

    const handoff = await req('/chat/handoff', {
      method: 'POST',
      token: testUserToken,
      body: { sessionId: chatSessionId },
    })
    assert.equal(handoff.status, 200)
    assert.equal(handoff.json.chat.mode, 'human')
    assert.equal(handoff.json.chat.status, 'waiting_human')

    const custAdminChats = await req('/admin/chats', { token: testUserToken })
    assert.equal(custAdminChats.status, 403)

    const admReply = await req(`/admin/chats/${chatSessionId}/reply`, {
      method: 'POST',
      token: adminToken,
      body: { message: 'Hello from NEXORA Human Support! Checking your order right now.' },
    })
    assert.equal(admReply.status, 200)
    assert.equal(admReply.json.chat.status, 'active_human')
    assert.equal(admReply.json.chat.messages.at(-1).sender, 'human')
    console.log('✓ Live Chat Support (AI + Human Handoff + Admin Reply) passed')

    // Verify placing order auto-saved the shipping address cleanly
    const addrRes = await req('/auth/addresses', { token: testUserToken })
    assert.equal(addrRes.status, 200)
    assert.equal(addrRes.json.addresses.length, 1)

    // Clean up temporary QA user, chat, address & order documents
    const db = mongoose.connection.db
    await db.collection('supportchats').deleteOne({ sessionId: chatSessionId })
    const tempUserDoc = await db.collection('users').findOne({ email: uniqueEmail })
    if (tempUserDoc) {
      await db.collection('addresses').deleteMany({ user: tempUserDoc._id })
    }
    await db.collection('users').deleteMany({ email: { $in: [uniqueEmail, uniqueAdminEmail] } })
    await db.collection('orders').deleteOne({ orderId: createdOrderId })
    await db.collection('carts').deleteMany({ items: { $size: 0 } })
    await db.collection('wishlists').deleteMany({ products: { $size: 0 } })
    await db.collection('coupons').updateOne({ code: 'NEXORA10' }, { $set: { usedCount: 0 } })
    console.log('✓ Cleaned up temporary test data cleanly')

    // 7. Verify live /api/health transition when MongoDB disconnects
    await mongoose.disconnect()
    const hDisconnected = await req('/health')
    assert.equal(hDisconnected.status, 200)
    assert.deepEqual(hDisconnected.json, {
      success: true,
      server: 'running',
      database: 'disconnected',
    })
    const prodDisconnected = await req('/products')
    assert.equal(prodDisconnected.status, 503)
    console.log('✓ GET /api/health reflects disconnected state cleanly:', hDisconnected.json)
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect()
    }
    server.close()
  }
}

run().catch(async (err) => {
  console.error('INTEGRATION TEST FAILED:', err)
  try { await mongoose.disconnect() } catch {}
  process.exit(1)
})
