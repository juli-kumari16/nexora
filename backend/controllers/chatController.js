import SupportChat from '../models/SupportChat.js'
import ApiError from '../utils/ApiError.js'
import asyncHandler from '../utils/asyncHandler.js'
import { generateAiReply, wantsHumanAgent } from '../utils/aiSupport.js'

const getWelcomeMessage = (user) => ({
  sender: 'ai',
  senderName: 'NEXORA AI Assistant',
  text: `Hi${user?.name ? ` ${user.name.split(' ')[0]}` : ''}! I'm NEXORA's AI Support Assistant. Ask me about products, coupons, shipping, or orders — or click "Talk to Human" anytime to chat live with our support team.`,
  suggestions: ['Track my order', 'Active promo codes', 'Shipping & warranty', 'Talk to Human Agent'],
})

const assertSessionAccess = (chat, user) => {
  if (chat.user && (!user || chat.user.toString() !== user._id.toString())) {
    throw new ApiError(403, 'Not authorized to access this support conversation.')
  }
}

const findOrCreateChat = async ({ sessionId, user, customerName, customerEmail }) => {
  if (!sessionId || !String(sessionId).trim()) {
    throw new ApiError(400, 'Chat sessionId is required.')
  }
  const cleanId = String(sessionId).trim()
  let chat = await SupportChat.findOne({ sessionId: cleanId })

  if (!chat) {
    chat = await SupportChat.create({
      sessionId: cleanId,
      user: user?._id || null,
      customerName: customerName?.trim() || user?.name || 'Guest Visitor',
      customerEmail: (customerEmail?.trim() || user?.email || '').toLowerCase(),
      mode: 'ai',
      status: 'open',
      messages: [getWelcomeMessage(user)],
      lastActivityAt: new Date(),
    })
    return chat
  }

  assertSessionAccess(chat, user)

  let changed = false
  if (user && !chat.user) {
    chat.user = user._id
    changed = true
  }
  if (user?.name && chat.customerName === 'Guest Visitor') {
    chat.customerName = user.name
    changed = true
  }
  if (user?.email && !chat.customerEmail) {
    chat.customerEmail = user.email
    changed = true
  }
  if (changed) await chat.save()

  return chat
}

// Customer: get or initialize chat session
export const getChatSession = asyncHandler(async (req, res) => {
  const sessionId = req.query.sessionId
  const chat = await findOrCreateChat({
    sessionId,
    user: req.user,
  })
  res.json({ success: true, chat })
})

// Customer: send message (AI auto-replies in AI mode; escalates to Human if requested)
export const sendCustomerMessage = asyncHandler(async (req, res) => {
  const { sessionId, message, customerName, customerEmail } = req.body
  if (!message || !String(message).trim()) {
    throw new ApiError(400, 'Message text cannot be empty.')
  }

  const chat = await findOrCreateChat({
    sessionId,
    user: req.user,
    customerName,
    customerEmail,
  })

  const text = String(message).trim()
  chat.messages.push({
    sender: 'customer',
    senderName: chat.customerName || 'You',
    text,
  })

  if (chat.status === 'resolved') {
    chat.status = chat.mode === 'human' ? 'waiting_human' : 'open'
  }

  if (chat.mode === 'ai' && wantsHumanAgent(text)) {
    chat.mode = 'human'
    chat.status = 'waiting_human'
    chat.messages.push({
      sender: 'system',
      senderName: 'NEXORA Support',
      text: 'Transferring you to a live Human Support Agent. Our team has received your conversation and will reply right here shortly.',
      suggestions: ['Switch back to AI Assistant'],
    })
  } else if (chat.mode === 'ai') {
    const aiReply = await generateAiReply({ message: text, user: req.user })
    chat.messages.push({
      sender: 'ai',
      senderName: 'NEXORA AI Assistant',
      text: aiReply.text,
      suggestions: aiReply.suggestions || [],
    })
  } else {
    // Human support mode: ensure status notifies admin inbox if not actively assigned
    if (chat.status !== 'active_human') {
      chat.status = 'waiting_human'
    }
  }

  chat.lastActivityAt = new Date()
  await chat.save()

  res.json({ success: true, chat })
})

// Customer: explicitly request Human Support handoff
export const requestHumanHandoff = asyncHandler(async (req, res) => {
  const { sessionId, customerName, customerEmail } = req.body
  const chat = await findOrCreateChat({
    sessionId,
    user: req.user,
    customerName,
    customerEmail,
  })

  if (chat.mode !== 'human') {
    chat.mode = 'human'
    chat.status = 'waiting_human'
    chat.messages.push({
      sender: 'system',
      senderName: 'NEXORA Support',
      text: 'Connected to Human Support queue. A NEXORA support specialist will respond here shortly.',
      suggestions: ['Switch back to AI Assistant'],
    })
    chat.lastActivityAt = new Date()
    await chat.save()
  }

  res.json({ success: true, chat })
})

// Customer: switch back to AI Assistant
export const switchBackToAi = asyncHandler(async (req, res) => {
  const { sessionId } = req.body
  const chat = await findOrCreateChat({
    sessionId,
    user: req.user,
  })

  if (chat.mode !== 'ai') {
    chat.mode = 'ai'
    chat.status = 'open'
    chat.messages.push({
      sender: 'system',
      senderName: 'NEXORA Support',
      text: 'Switched back to NEXORA AI Assistant for instant answers.',
      suggestions: ['Track my order', 'Active promo codes', 'Talk to Human Agent'],
    })
    chat.lastActivityAt = new Date()
    await chat.save()
  }

  res.json({ success: true, chat })
})

// Admin: list all support conversations
export const getAdminChats = asyncHandler(async (_req, res) => {
  const chats = await SupportChat.find().sort({ lastActivityAt: -1 }).limit(100)
  res.json({ success: true, chats })
})

// Admin: get single chat by sessionId or _id
export const getAdminChatById = asyncHandler(async (req, res) => {
  const chat = await SupportChat.findOne({ sessionId: req.params.sessionId })
  if (!chat) throw new ApiError(404, 'Support chat session not found.')
  res.json({ success: true, chat })
})

// Admin: send live Human Agent reply
export const sendAdminReply = asyncHandler(async (req, res) => {
  const { message } = req.body
  if (!message || !String(message).trim()) {
    throw new ApiError(400, 'Reply message cannot be empty.')
  }

  const chat = await SupportChat.findOne({ sessionId: req.params.sessionId })
  if (!chat) throw new ApiError(404, 'Support chat session not found.')

  const wasAi = chat.mode === 'ai'
  chat.mode = 'human'
  chat.status = 'active_human'
  chat.assignedAdmin = req.admin._id
  chat.assignedAdminName = req.admin.name

  if (wasAi) {
    chat.messages.push({
      sender: 'system',
      senderName: 'NEXORA Support',
      text: `${req.admin.name} (Human Support Specialist) joined the chat.`,
    })
  }

  chat.messages.push({
    sender: 'human',
    senderName: `${req.admin.name} (Support Team)`,
    text: String(message).trim(),
  })
  chat.lastActivityAt = new Date()
  await chat.save()

  res.json({ success: true, chat })
})

// Admin: update chat status or hand back to AI
export const updateAdminChatStatus = asyncHandler(async (req, res) => {
  const { status, mode } = req.body
  const chat = await SupportChat.findOne({ sessionId: req.params.sessionId })
  if (!chat) throw new ApiError(404, 'Support chat session not found.')

  if (mode && ['ai', 'human'].includes(mode)) {
    chat.mode = mode
  }
  if (status && ['open', 'waiting_human', 'active_human', 'resolved'].includes(status)) {
    chat.status = status
    if (status === 'resolved') {
      chat.messages.push({
        sender: 'system',
        senderName: 'NEXORA Support',
        text: 'This conversation has been marked resolved. Send a new message anytime to reopen.',
      })
    }
  }
  chat.lastActivityAt = new Date()
  await chat.save()

  res.json({ success: true, chat })
})
