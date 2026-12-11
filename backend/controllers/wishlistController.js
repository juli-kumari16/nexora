import Wishlist from '../models/Wishlist.js'
import ApiError from '../utils/ApiError.js'
import asyncHandler from '../utils/asyncHandler.js'
import { findProductByIdentifier } from './productController.js'

const serializeWishlist = async (wishlistDoc) => {
  if (!wishlistDoc) return { products: [], productIds: [] }
  await wishlistDoc.populate('products')
  const products = wishlistDoc.products.filter(Boolean).map((p) => p.toJSON())
  const productIds = products.map((p) => p.id)
  return { products, productIds }
}

export const getWishlist = asyncHandler(async (req, res) => {
  let wishlist = await Wishlist.findOne({ user: req.user._id })
  if (!wishlist) {
    wishlist = await Wishlist.create({ user: req.user._id, products: [] })
  }
  const data = await serializeWishlist(wishlist)
  res.json({ success: true, ...data })
})

export const addToWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.body
  if (!productId) throw new ApiError(400, 'productId is required.')

  const product = await findProductByIdentifier(productId)
  if (!product) throw new ApiError(404, 'Product not found.')

  let wishlist = await Wishlist.findOne({ user: req.user._id })
  if (!wishlist) {
    wishlist = new Wishlist({ user: req.user._id, products: [] })
  }

  const alreadyExists = wishlist.products.some(
    (id) => id.toString() === product._id.toString()
  )
  if (!alreadyExists) {
    wishlist.products.unshift(product._id)
    await wishlist.save()
  }

  const data = await serializeWishlist(wishlist)
  res.status(200).json({
    success: true,
    message: `Saved ${product.name} to wishlist.`,
    ...data,
  })
})

export const removeFromWishlist = asyncHandler(async (req, res) => {
  const product = await findProductByIdentifier(req.params.productId)
  const wishlist = await Wishlist.findOne({ user: req.user._id })
  if (!wishlist) {
    return res.json({ success: true, products: [], productIds: [] })
  }

  if (product) {
    wishlist.products = wishlist.products.filter(
      (id) => id.toString() !== product._id.toString()
    )
    await wishlist.save()
  }

  const data = await serializeWishlist(wishlist)
  res.json({
    success: true,
    message: 'Removed item from wishlist.',
    ...data,
  })
})

export const clearWishlist = asyncHandler(async (req, res) => {
  const wishlist = await Wishlist.findOne({ user: req.user._id })
  if (wishlist) {
    wishlist.products = []
    await wishlist.save()
  }
  res.json({ success: true, message: 'Wishlist cleared.', products: [], productIds: [] })
})
