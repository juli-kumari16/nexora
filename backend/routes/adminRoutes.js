import express from 'express'
import {
  getDashboardStats,
  getAllOrders,
  getAdminOrderById,
  updateOrderStatus,
  getCustomers,
  getInventory,
  updateInventoryStock,
} from '../controllers/adminController.js'
import {
  createProduct,
  updateProduct,
  deleteProduct,
} from '../controllers/productController.js'
import {
  createCategory,
  updateCategory,
  deleteCategory,
  createBrand,
  updateBrand,
  deleteBrand,
  updateStoreConfig,
} from '../controllers/catalogController.js'
import { getReviews, deleteReview } from '../controllers/reviewController.js'
import {
  getAllCoupons,
  createCoupon,
  updateCoupon,
  deleteCoupon,
} from '../controllers/couponController.js'
import {
  getAdminChats,
  getAdminChatById,
  sendAdminReply,
  updateAdminChatStatus,
} from '../controllers/chatController.js'
import { uploadImage, getMediaAssets } from '../controllers/uploadController.js'
import { protectAdmin, adminOnly } from '../middleware/authMiddleware.js'

const router = express.Router()

router.use(protectAdmin, adminOnly)

router.get('/stats', getDashboardStats)

router.get('/orders', getAllOrders)
router.get('/orders/:id', getAdminOrderById)
router.put('/orders/:id/status', updateOrderStatus)

router.get('/customers', getCustomers)

router.get('/inventory', getInventory)
router.patch('/inventory/:id', updateInventoryStock)

router.post('/products', createProduct)
router.put('/products/:id', updateProduct)
router.delete('/products/:id', deleteProduct)

router.post('/categories', createCategory)
router.put('/categories/:id', updateCategory)
router.delete('/categories/:id', deleteCategory)

router.post('/brands', createBrand)
router.put('/brands/:id', updateBrand)
router.delete('/brands/:id', deleteBrand)

router.get('/reviews', getReviews)
router.delete('/reviews/:id', deleteReview)

router.get('/coupons', getAllCoupons)
router.post('/coupons', createCoupon)
router.put('/coupons/:id', updateCoupon)
router.delete('/coupons/:id', deleteCoupon)

router.put('/store-config', updateStoreConfig)

router.get('/chats', getAdminChats)
router.get('/chats/:sessionId', getAdminChatById)
router.post('/chats/:sessionId/reply', sendAdminReply)
router.patch('/chats/:sessionId/status', updateAdminChatStatus)

router.post('/upload-image', uploadImage)
router.get('/media', getMediaAssets)

export default router
