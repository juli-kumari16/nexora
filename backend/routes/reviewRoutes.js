import express from 'express'
import {
  getReviews,
  getProductReviews,
  createReview,
  updateReview,
  deleteReview,
} from '../controllers/reviewController.js'
import { protect, protectAny } from '../middleware/authMiddleware.js'

const router = express.Router()

router.get('/', getReviews)
router.get('/product/:productId', getProductReviews)

router.post('/', protect, createReview)
router.put('/:id', protectAny, updateReview)
router.delete('/:id', protectAny, deleteReview)

export default router
