import express from 'express'
import {
  getChatSession,
  sendCustomerMessage,
  requestHumanHandoff,
  switchBackToAi,
} from '../controllers/chatController.js'
import { optionalProtect } from '../middleware/authMiddleware.js'

const router = express.Router()

router.get('/session', optionalProtect, getChatSession)
router.post('/message', optionalProtect, sendCustomerMessage)
router.post('/handoff', optionalProtect, requestHumanHandoff)
router.post('/ai', optionalProtect, switchBackToAi)

export default router
