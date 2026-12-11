import { useEffect, useRef, useState } from 'react'
import {
  MessageCircle,
  X,
  Send,
  Bot,
  Headset,
  Sparkles,
  UserCheck,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useCompare } from '../../context/CompareContext'
import { chatApi } from '../../services/api'

const getOrCreateSessionId = (userId) => {
  const storageKey = `nexora_support_session_${userId || 'guest'}`
  try {
    const existing = localStorage.getItem(storageKey)
    if (existing) return existing
    const created = `chat_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
    localStorage.setItem(storageKey, created)
    return created
  } catch {
    return `chat_${Date.now().toString(36)}`
  }
}

export default function LiveChatWidget() {
  const { user } = useAuth()
  const { compareCount } = useCompare()

  const [isOpen, setIsOpen] = useState(false)
  const [chat, setChat] = useState(null)
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const bottomRef = useRef(null)

  const sessionId = getOrCreateSessionId(user?.id || user?._id)

  useEffect(() => {
    if (!isOpen) return
    let active = true

    const fetchSession = (showLoader = false) => {
      if (showLoader) setLoading(true)
      chatApi
        .getSession(sessionId)
        .then((res) => {
          if (active && res?.chat) {
            setChat(res.chat)
            setError('')
          }
        })
        .catch((err) => {
          if (active) setError(err.message || 'Live support is currently unavailable.')
        })
        .finally(() => {
          if (active && showLoader) setLoading(false)
        })
    }

    Promise.resolve().then(() => fetchSession(!chat))
    const timer = setInterval(() => fetchSession(false), 3000)

    return () => {
      active = false
      clearInterval(timer)
    }
  }, [isOpen, sessionId]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (isOpen && bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [isOpen, chat?.messages?.length])

  const handleRequestHuman = async () => {
    setSending(true)
    setError('')
    try {
      const res = await chatApi.requestHuman({
        sessionId,
        customerName: user?.name,
        customerEmail: user?.email,
      })
      if (res?.chat) setChat(res.chat)
    } catch (err) {
      setError(err.message || 'Unable to connect to human agent.')
    } finally {
      setSending(false)
    }
  }

  const handleSwitchAi = async () => {
    setSending(true)
    setError('')
    try {
      const res = await chatApi.switchToAi(sessionId)
      if (res?.chat) setChat(res.chat)
    } catch (err) {
      setError(err.message || 'Unable to switch to AI assistant.')
    } finally {
      setSending(false)
    }
  }

  const sendText = async (rawText) => {
    const text = String(rawText || '').trim()
    if (!text || sending) return

    if (text.toLowerCase() === 'talk to human agent') {
      await handleRequestHuman()
      return
    }
    if (text.toLowerCase() === 'switch back to ai assistant') {
      await handleSwitchAi()
      return
    }

    setInput('')
    setSending(true)
    setError('')
    try {
      const res = await chatApi.sendMessage({
        sessionId,
        message: text,
        customerName: user?.name,
        customerEmail: user?.email,
      })
      if (res?.chat) setChat(res.chat)
    } catch (err) {
      setError(err.message || 'Failed to send message.')
      setInput(text)
    } finally {
      setSending(false)
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    sendText(input)
  }

  const isHumanMode = chat?.mode === 'human'
  const lastMsg = chat?.messages?.[chat.messages.length - 1]
  const latestSuggestions = Array.isArray(lastMsg?.suggestions) ? lastMsg.suggestions : []

  return (
    <div
      className={`fixed right-4 sm:right-5 z-40 transition-all ${
        compareCount > 0 ? 'bottom-20 sm:bottom-5' : 'bottom-5'
      }`}
    >
      {isOpen ? (
        <div className="flex h-[500px] max-h-[calc(100vh-5rem)] w-[calc(100vw-2rem)] sm:w-96 flex-col overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-2xl">
          {/* Chat Header */}
          <div className="bg-[#101828] px-4 py-3.5 text-white">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                    isHumanMode ? 'bg-[#16A34A]' : 'bg-[#2563EB]'
                  }`}
                >
                  {isHumanMode ? (
                    <Headset className="h-5 w-5 text-white" />
                  ) : (
                    <Bot className="h-5 w-5 text-white" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold leading-tight truncate">
                    NEXORA Live Support
                  </p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-300">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    {isHumanMode
                      ? chat?.status === 'active_human'
                        ? `${chat.assignedAdminName || 'Agent'} Connected`
                        : 'Human Support Queue'
                      : 'AI Assistant · Instant'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close live chat"
                className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Mode Switch Bar */}
            <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl bg-slate-800/80 px-2.5 py-1.5 text-[11px]">
              <span className="text-slate-300">
                {isHumanMode ? 'Chatting with Human Support' : 'Need a human specialist?'}
              </span>
              {isHumanMode ? (
                <button
                  type="button"
                  disabled={sending}
                  onClick={handleSwitchAi}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-700 px-2.5 py-1 font-semibold text-white hover:bg-[#2563EB] transition-colors"
                >
                  <Sparkles className="h-3 w-3" />
                  Switch to AI
                </button>
              ) : (
                <button
                  type="button"
                  disabled={sending}
                  onClick={handleRequestHuman}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#2563EB] px-2.5 py-1 font-semibold text-white hover:bg-[#1D4ED8] transition-colors"
                >
                  <Headset className="h-3 w-3" />
                  Talk to Human
                </button>
              )}
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto bg-[#F5F7FA] p-4 space-y-3">
            {loading && !chat ? (
              <p className="text-center text-xs text-[#667085] py-8">
                Connecting to NEXORA support...
              </p>
            ) : (
              (chat?.messages || []).map((msg, idx) => {
                if (msg.sender === 'system') {
                  return (
                    <div key={msg.id || idx} className="text-center">
                      <span className="inline-block rounded-full border border-[#E5E7EB] bg-white px-3 py-1 text-[11px] font-medium text-[#667085]">
                        {msg.text}
                      </span>
                    </div>
                  )
                }

                const isCustomer = msg.sender === 'customer'
                const isHuman = msg.sender === 'human'

                return (
                  <div
                    key={msg.id || idx}
                    className={`flex flex-col ${isCustomer ? 'items-end' : 'items-start'}`}
                  >
                    {!isCustomer && (
                      <span className="mb-1 inline-flex items-center gap-1 text-[10px] font-semibold text-[#667085]">
                        {isHuman ? (
                          <UserCheck className="h-3 w-3 text-[#16A34A]" />
                        ) : (
                          <Bot className="h-3 w-3 text-[#2563EB]" />
                        )}
                        {msg.senderName}
                      </span>
                    )}
                    <div
                      className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line ${
                        isCustomer
                          ? 'bg-[#2563EB] text-white rounded-br-sm'
                          : isHuman
                            ? 'bg-emerald-50 border border-emerald-200 text-[#101828] rounded-bl-sm'
                            : 'bg-white border border-[#E5E7EB] text-[#101828] rounded-bl-sm shadow-2xs'
                      }`}
                    >
                      {msg.text}
                    </div>
                  </div>
                )
              })
            )}

            {latestSuggestions.length > 0 && !loading && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {latestSuggestions.map((sug) => (
                  <button
                    key={sug}
                    type="button"
                    disabled={sending}
                    onClick={() => sendText(sug)}
                    className="rounded-full border border-[#2563EB]/30 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#2563EB] hover:bg-blue-50 transition-colors"
                  >
                    {sug}
                  </button>
                ))}
              </div>
            )}

            {error && (
              <p className="text-center text-[11px] font-medium text-[#EF4444]">
                {error}
              </p>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Message Input */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-[#E5E7EB] bg-white p-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                isHumanMode
                  ? 'Message human support agent...'
                  : 'Ask AI about products, orders, coupons...'
              }
              className="flex-1 rounded-xl border border-[#E5E7EB] bg-[#F5F7FA] px-3.5 py-2 text-xs text-[#101828] outline-none focus:border-[#2563EB] focus:bg-white"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label="Send support message"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#2563EB] text-white hover:bg-[#1D4ED8] disabled:opacity-50 transition-colors"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open Live Chat Support"
          className="inline-flex items-center gap-2.5 rounded-full bg-[#101828] px-4 py-3 text-xs font-bold text-white shadow-xl hover:bg-[#2563EB] transition-all"
        >
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" />
          </span>
          <MessageCircle className="h-4 w-4" />
          <span>Live Support</span>
        </button>
      )}
    </div>
  )
}
