import express from 'express'
import {
  createOrder,
  getMyOrders,
  getOrderById,
  trackOrder,
  cancelOrder,
} from '../controllers/orderController.js'
import { protect, optionalProtect } from '../middleware/authMiddleware.js'

const router = express.Router()

router.get('/track/:orderId', optionalProtect, trackOrder)

router.use(protect)

router.post('/', createOrder)
router.get('/my', getMyOrders)
router.get('/:id', getOrderById)
router.put('/:id/cancel', cancelOrder)

export default router
