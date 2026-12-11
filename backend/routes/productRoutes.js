import express from 'express'
import {
  getProducts,
  getProductById,
  getProductsByCategory,
  getProductsByBrand,
  createProduct,
  updateProduct,
  deleteProduct,
} from '../controllers/productController.js'
import { protectAdmin, adminOnly } from '../middleware/authMiddleware.js'

const router = express.Router()

router.get('/', getProducts)
router.get('/category/:slug', getProductsByCategory)
router.get('/brand/:brand', getProductsByBrand)
router.get('/:id', getProductById)

router.post('/', protectAdmin, adminOnly, createProduct)
router.put('/:id', protectAdmin, adminOnly, updateProduct)
router.delete('/:id', protectAdmin, adminOnly, deleteProduct)

export default router
