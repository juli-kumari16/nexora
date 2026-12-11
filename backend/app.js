import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'
import morgan from 'morgan'

import { isDbConnected } from './config/db.js'
import { sanitizeRequestMiddleware } from './utils/sanitize.js'
import { requireDb } from './middleware/dbGuardMiddleware.js'
import { notFound, errorHandler } from './middleware/errorMiddleware.js'

import authRoutes from './routes/authRoutes.js'
import productRoutes from './routes/productRoutes.js'
import categoryRoutes from './routes/categoryRoutes.js'
import brandRoutes from './routes/brandRoutes.js'
import cartRoutes from './routes/cartRoutes.js'
import wishlistRoutes from './routes/wishlistRoutes.js'
import orderRoutes from './routes/orderRoutes.js'
import reviewRoutes from './routes/reviewRoutes.js'
import couponRoutes from './routes/couponRoutes.js'
import adminRoutes from './routes/adminRoutes.js'
import storeRoutes from './routes/storeRoutes.js'
import chatRoutes from './routes/chatRoutes.js'
import uploadRoutes from './routes/uploadRoutes.js'
import paymentRoutes from './routes/paymentRoutes.js'
import { handleRazorpayWebhook } from './controllers/paymentController.js'

const app = express()

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean)

app.use(helmet({ crossOriginResourcePolicy: false }))
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true)
      }
      return callback(new Error(`CORS blocked for origin: ${origin}`))
    },
    credentials: true,
  })
)
app.post(
  '/api/payment/webhook',
  express.raw({ type: 'application/json' }),
  requireDb,
  handleRazorpayWebhook
)

app.use(express.json({ limit: '15mb' }))
app.use(express.urlencoded({ extended: true, limit: '15mb' }))
app.use(cookieParser())
app.use(sanitizeRequestMiddleware)

if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'))
}

app.get('/api/health', (_req, res) => {
  const connected = isDbConnected()
  res.status(200).json({
    success: true,
    server: 'running',
    database: connected ? 'connected' : 'disconnected',
  })
})

app.use('/api/auth', requireDb, authRoutes)
app.use('/api/products', requireDb, productRoutes)
app.use('/api/categories', requireDb, categoryRoutes)
app.use('/api/brands', requireDb, brandRoutes)
app.use('/api/cart', requireDb, cartRoutes)
app.use('/api/wishlist', requireDb, wishlistRoutes)
app.use('/api/orders', requireDb, orderRoutes)
app.use('/api/reviews', requireDb, reviewRoutes)
app.use('/api/coupons', requireDb, couponRoutes)
app.use('/api/admin', requireDb, adminRoutes)
app.use('/api/store-config', requireDb, storeRoutes)
app.use('/api/chat', requireDb, chatRoutes)
app.use('/api/upload', requireDb, uploadRoutes)
app.use('/api/payment', requireDb, paymentRoutes)

app.use(notFound)
app.use(errorHandler)

export default app
