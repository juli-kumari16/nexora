import Review from '../models/Review.js'
import Order from '../models/Order.js'
import Product from '../models/Product.js'
import ApiError from '../utils/ApiError.js'
import asyncHandler from '../utils/asyncHandler.js'
import { findProductByIdentifier } from './productController.js'

export const recalculateProductRating = async (productObjectId) => {
  const stats = await Review.aggregate([
    { $match: { product: productObjectId } },
    {
      $group: {
        _id: '$product',
        avgRating: { $avg: '$rating' },
        totalReviews: { $sum: 1 },
      },
    },
  ])

  const product = await Product.findById(productObjectId)
  if (!product) return

  if (stats.length > 0) {
    product.rating = Math.round(stats[0].avgRating * 10) / 10
    product.reviewCount = stats[0].totalReviews
  } else {
    product.rating = 4.5
    product.reviewCount = 0
  }
  await product.save()
}

export const getReviews = asyncHandler(async (req, res) => {
  const filter = {}
  if (req.query.productId) {
    const product = await findProductByIdentifier(req.query.productId)
    if (product) filter.product = product._id
  }
  const reviews = await Review.find(filter).sort({ createdAt: -1 })
  res.json({ success: true, reviews })
})

export const getProductReviews = asyncHandler(async (req, res) => {
  const product = await findProductByIdentifier(req.params.productId)
  if (!product) throw new ApiError(404, 'Product not found.')

  const reviews = await Review.find({ product: product._id }).sort({ createdAt: -1 })
  res.json({ success: true, reviews })
})

export const createReview = asyncHandler(async (req, res) => {
  const { productId, rating, comment, customerName } = req.body
  if (!productId || !rating || !comment?.trim()) {
    throw new ApiError(400, 'Product, rating, and review comment are required.')
  }

  const numericRating = Number(rating)
  if (Number.isNaN(numericRating) || numericRating < 1 || numericRating > 5) {
    throw new ApiError(400, 'Rating must be between 1 and 5.')
  }

  const product = await findProductByIdentifier(productId)
  if (!product) throw new ApiError(404, 'Product not found.')

  const purchasedOrder = await Order.exists({
    user: req.user._id,
    status: { $ne: 'Cancelled' },
    'items.product': product._id,
  })

  const review = await Review.create({
    product: product._id,
    productId: product.legacyId || product._id.toString(),
    productName: product.name,
    user: req.user._id,
    customerName: customerName?.trim() || req.user.name,
    role: purchasedOrder ? 'Verified NEXORA Buyer' : 'NEXORA Member',
    rating: numericRating,
    comment: comment.trim(),
    verified: Boolean(purchasedOrder),
  })

  await recalculateProductRating(product._id)
  res.status(201).json({
    success: true,
    message: 'Thank you! Your review has been published.',
    review,
  })
})

export const updateReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id)
  if (!review) throw new ApiError(404, 'Review not found.')

  const isOwner = review.user && review.user.toString() === req.user._id.toString()
  if (!isOwner && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized to edit this review.')
  }

  if (req.body.rating !== undefined) {
    const r = Number(req.body.rating)
    if (Number.isNaN(r) || r < 1 || r > 5) {
      throw new ApiError(400, 'Rating must be between 1 and 5.')
    }
    review.rating = r
  }
  if (req.body.comment !== undefined) {
    if (!String(req.body.comment).trim()) {
      throw new ApiError(400, 'Comment cannot be empty.')
    }
    review.comment = String(req.body.comment).trim()
  }

  await review.save()
  await recalculateProductRating(review.product)

  res.json({ success: true, message: 'Review updated.', review })
})

export const deleteReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id)
  if (!review) throw new ApiError(404, 'Review not found.')

  const isOwner = review.user && review.user.toString() === req.user._id.toString()
  if (!isOwner && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized to delete this review.')
  }

  const productId = review.product
  await review.deleteOne()
  await recalculateProductRating(productId)

  res.json({ success: true, message: 'Review deleted.' })
})
