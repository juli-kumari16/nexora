import express from 'express'
import {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from '../controllers/catalogController.js'
import { protectAdmin, adminOnly } from '../middleware/authMiddleware.js'

const router = express.Router()

router.get('/', getCategories)
router.post('/', protectAdmin, adminOnly, createCategory)
router.put('/:id', protectAdmin, adminOnly, updateCategory)
router.delete('/:id', protectAdmin, adminOnly, deleteCategory)

export default router
