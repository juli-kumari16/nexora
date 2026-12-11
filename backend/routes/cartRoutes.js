import express from 'express'
import {
  getCart,
  addToCart,
  updateCartItemQuantity,
  removeCartItem,
  clearCart,
} from '../controllers/cartController.js'
import { protect } from '../middleware/authMiddleware.js'

const router = express.Router()

router.use(protect)

router.get('/', getCart)
router.post('/', addToCart)
router.put('/:itemKey', updateCartItemQuantity)
router.delete('/:itemKey', removeCartItem)
router.delete('/', clearCart)

export default router
