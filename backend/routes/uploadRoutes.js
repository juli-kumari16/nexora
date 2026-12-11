import express from 'express'
import { uploadImage } from '../controllers/uploadController.js'
import { protectAny } from '../middleware/authMiddleware.js'

const router = express.Router()

router.post('/image', protectAny, uploadImage)

export default router
