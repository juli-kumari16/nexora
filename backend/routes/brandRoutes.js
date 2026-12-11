import express from 'express'
import {
  getBrands,
  createBrand,
  updateBrand,
  deleteBrand,
} from '../controllers/catalogController.js'
import { protectAdmin, adminOnly } from '../middleware/authMiddleware.js'

const router = express.Router()

router.get('/', getBrands)
router.post('/', protectAdmin, adminOnly, createBrand)
router.put('/:id', protectAdmin, adminOnly, updateBrand)
router.delete('/:id', protectAdmin, adminOnly, deleteBrand)

export default router
