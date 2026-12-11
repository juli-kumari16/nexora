import Order, { ORDER_STATUSES } from '../models/Order.js'
import Product from '../models/Product.js'
import User from '../models/User.js'
import Review from '../models/Review.js'
import ApiError from '../utils/ApiError.js'
import asyncHandler from '../utils/asyncHandler.js'
import { adjustProductStock } from './orderController.js'
import { findProductByIdentifier } from './productController.js'
import { isValidObjectId } from '../utils/sanitize.js'

export const getDashboardStats = asyncHandler(async (_req, res) => {
  const [orders, products, customerCount, reviewCount] = await Promise.all([
    Order.find().sort({ createdAt: -1 }),
    Product.find({ isActive: { $ne: false } }),
    User.countDocuments({ role: 'customer' }),
    Review.countDocuments(),
  ])

  const isCountedOrder = (o) =>
    o.status !== 'Cancelled' && (o.paymentGateway !== 'razorpay' || o.paymentStatus === 'Paid')
  const validOrders = orders.filter(isCountedOrder)
  const totalRevenue = validOrders.reduce((sum, o) => sum + (o.total || 0), 0)
  const activeOrders = validOrders.filter((o) => o.status !== 'Delivered').length
  const lowStockProducts = products.filter((p) => p.stock <= 8)
  const outOfStockCount = products.filter((p) => p.stock === 0).length
  const topSelling = [...products]
    .sort((a, b) => (b.reviewCount || 0) - (a.reviewCount || 0))
    .slice(0, 5)

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const now = new Date()
  const salesBuckets = []
  const bucketMap = new Map()
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    const bucket = { key, month: monthNames[d.getMonth()], revenue: 0, orders: 0 }
    salesBuckets.push(bucket)
    bucketMap.set(key, bucket)
  }

  const statusBreakdown = {}
  for (const order of orders) {
    statusBreakdown[order.status] = (statusBreakdown[order.status] || 0) + 1
    if (!isCountedOrder(order)) continue
    const rawDate = order.date || order.createdAt
    const parsed = rawDate ? new Date(rawDate) : now
    if (!Number.isNaN(parsed.getTime())) {
      const key = `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, '0')}`
      const bucket = bucketMap.get(key)
      if (bucket) {
        bucket.revenue += order.total || 0
        bucket.orders += 1
      }
    }
  }

  res.json({
    success: true,
    stats: {
      totalRevenue,
      totalOrders: orders.length,
      activeOrders,
      totalProducts: products.length,
      inStockProducts: products.filter((p) => p.stock > 0).length,
      lowStockCount: lowStockProducts.length,
      outOfStockCount,
      totalCustomers: customerCount,
      totalReviews: reviewCount,
    },
    salesAnalytics: {
      monthlySales: salesBuckets.map(({ month, revenue, orders: count }) => ({
        month,
        revenue,
        orders: count,
      })),
      statusBreakdown,
    },
    lowStockProducts,
    topSelling,
    recentOrders: orders.slice(0, 8),
  })
})

export const getAllOrders = asyncHandler(async (_req, res) => {
  const orders = await Order.find().sort({ createdAt: -1 })
  res.json({ success: true, orders })
})

export const getAdminOrderById = asyncHandler(async (req, res) => {
  const identifier = req.params.id
  const order = isValidObjectId(identifier)
    ? await Order.findById(identifier)
    : await Order.findOne({
        orderId: new RegExp(
          `^${String(identifier).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`,
          'i'
        ),
      })
  if (!order) throw new ApiError(404, 'Order not found.')
  res.json({ success: true, order })
})

export const updateOrderStatus = asyncHandler(async (req, res) => {
  const { status, paymentStatus, note } = req.body
  const identifier = req.params.id
  const order = isValidObjectId(identifier)
    ? await Order.findById(identifier)
    : await Order.findOne({ orderId: identifier })

  if (!order) throw new ApiError(404, 'Order not found.')

  if (status) {
    if (!ORDER_STATUSES.includes(status)) {
      throw new ApiError(400, `Invalid status. Allowed values: ${ORDER_STATUSES.join(', ')}`)
    }

    const previousStatus = order.status
    if (status === 'Cancelled' && previousStatus !== 'Cancelled') {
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
      order.cancelledAt = new Date()
      if (order.paymentStatus === 'Paid') order.paymentStatus = 'Refunded'
    }

    order.status = status
    order.statusHistory.push({
      status,
      note: note?.trim() || `Status updated to ${status} by admin`,
    })

    if (
      status === 'Delivered' &&
      order.paymentStatus === 'Pending' &&
      order.paymentGateway !== 'razorpay'
    ) {
      order.paymentStatus = 'Paid'
    }
  }

  if (paymentStatus) {
    if (
      paymentStatus === 'Paid' &&
      order.paymentGateway === 'razorpay' &&
      (!order.paymentVerified || !order.razorpayPaymentId)
    ) {
      throw new ApiError(
        400,
        'Razorpay payments cannot be manually marked as Paid before server-side Razorpay verification.'
      )
    }
    order.paymentStatus = paymentStatus
  }

  await order.save()
  res.json({
    success: true,
    message: `Order ${order.orderId} updated to ${order.status}.`,
    order,
  })
})

export const getCustomers = asyncHandler(async (_req, res) => {
  const [users, orders] = await Promise.all([
    User.find({ role: 'customer' }).sort({ createdAt: -1 }),
    Order.find(),
  ])

  const spendByEmail = new Map()
  for (const order of orders) {
    if (!isCountedOrder(order)) continue
    const key = order.email?.toLowerCase() || order.user?.toString()
    if (!key) continue
    const prev = spendByEmail.get(key) || { ordersCount: 0, totalSpent: 0, lastOrder: order.date }
    prev.ordersCount += 1
    prev.totalSpent += order.total || 0
    if (!prev.lastOrder || order.date > prev.lastOrder) prev.lastOrder = order.date
    spendByEmail.set(key, prev)
  }

  const customers = users.map((u) => {
    const metrics = spendByEmail.get(u.email.toLowerCase()) || {
      ordersCount: 0,
      totalSpent: 0,
      lastOrder: null,
    }
    return {
      ...u.toJSON(),
      ...metrics,
    }
  })

  res.json({ success: true, customers })
})

export const getInventory = asyncHandler(async (_req, res) => {
  const products = await Product.find({ isActive: { $ne: false } }).sort({ stock: 1 })
  res.json({
    success: true,
    summary: {
      inStock: products.filter((p) => p.stock > 8).length,
      lowStock: products.filter((p) => p.stock > 0 && p.stock <= 8).length,
      outOfStock: products.filter((p) => p.stock === 0).length,
    },
    products,
  })
})

export const updateInventoryStock = asyncHandler(async (req, res) => {
  const { stock } = req.body
  if (stock === undefined || Number.isNaN(Number(stock)) || Number(stock) < 0) {
    throw new ApiError(400, 'A valid non-negative stock value is required.')
  }

  const product = await findProductByIdentifier(req.params.id)
  if (!product) throw new ApiError(404, 'Product not found.')

  product.stock = Math.max(0, Math.floor(Number(stock)))
  await product.save()

  res.json({
    success: true,
    message: `Stock updated to ${product.stock} for ${product.name}.`,
    product,
  })
})
