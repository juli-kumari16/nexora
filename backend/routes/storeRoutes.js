import express from 'express'
import { getStoreConfig, updateStoreConfig } from '../controllers/catalogController.js'
import { protectAdmin, adminOnly } from '../middleware/authMiddleware.js'

const router = express.Router()

router.get('/', getStoreConfig)
router.put('/', protectAdmin, adminOnly, updateStoreConfig)

export default router
