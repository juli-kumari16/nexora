import { useEffect, useState } from 'react'
import { Bot, Headset, Send, CheckCircle2, RefreshCw } from 'lucide-react'
import { adminApi } from '../../services/api'
import { useToast } from '../../context/ToastContext'

const STATUS_BADGES = {
  waiting_human: { label: 'Needs Human', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  active_human: { label: 'Human Active', cls: 'bg-emerald-50 text-[#16A34A] border-emerald-200' },
  open: { label: 'AI Bot', cls: 'bg-blue-50 text-[#2563EB] border-blue-200' },
  resolved: { label: 'Resolved', cls: 'bg-slate-100 text-[#667085] border-[#E5E7EB]' },
}

export default function AdminSupport() {
  const { showToast } = useToast()
  const [chats, setChats] = useState([])
  const [selectedSessionId, setSelectedSessionId] = useState(null)
  const [filter, setFilter] = useState('all')
  const [replyText, setReplyText] = useState('')
  const [sending, setSending] = useState(false)
  const [loading, setLoading] = useState(true)

  const loadChats = () =>
    adminApi
      .getChats()
      .then((res) => {
        const list = res?.chats || []
        setChats(list)
        setSelectedSessionId((prev) => prev || list[0]?.sessionId || null)
      })
      .catch(() => {})

  useEffect(() => {
    let active = true
    Promise.resolve()
      .then(() => adminApi.getChats())
      .then((res) => {
        if (!active) return
        const list = res?.chats || []
        setChats(list)
        setSelectedSessionId((prev) => prev || list[0]?.sessionId || null)
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false)
      })

    const timer = setInterval(() => {
      adminApi
        .getChats()
        .then((res) => {
          if (active && res?.chats) setChats(res.chats)
        })
        .catch(() => {})
    }, 4000)

    return () => {
      active = false
      clearInterval(timer)
    }
  }, [])

  const filteredChats = chats.filter((c) => {
    if (filter === 'all') return true
    return c.status === filter
  })

  const activeChat =
    chats.find((c) => c.sessionId === selectedSessionId) || filteredChats[0] || null

  const handleSendReply = async (e) => {
    e.preventDefault()
    if (!activeChat || !replyText.trim() || sending) return
    setSending(true)
    try {
      const res = await adminApi.replyToChat(activeChat.sessionId, replyText.trim())
      if (res?.chat) {
        setChats((prev) =>
          prev.map((c) => (c.sessionId === res.chat.sessionId ? res.chat : c))
        )
      }
      setReplyText('')
    } catch (err) {
      showToast(err.message || 'Failed to send reply', 'error')
    } finally {
      setSending(false)
    }
  }

  const handleStatusChange = async (status, mode) => {
    if (!activeChat) return
    try {
      const res = await adminApi.updateChatStatus(activeChat.sessionId, { status, mode })
      if (res?.chat) {
        setChats((prev) =>
          prev.map((c) => (c.sessionId === res.chat.sessionId ? res.chat : c))
        )
        showToast('Chat updated', 'success')
      }
    } catch (err) {
      showToast(err.message || 'Unable to update chat status', 'error')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-[#101828]">
            Live Customer Support (AI & Human)
          </h2>
          <p className="text-sm text-[#667085]">
            Monitor AI conversations and reply live as a Human Support Specialist.
          </p>
        </div>

        <button
          type="button"
          onClick={loadChats}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2 text-xs font-semibold text-[#101828] hover:border-[#2563EB]"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh Inbox
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { key: 'all', label: `All (${chats.length})` },
          {
            key: 'waiting_human',
            label: `Needs Human (${chats.filter((c) => c.status === 'waiting_human').length})`,
          },
          {
            key: 'active_human',
            label: `Active Human (${chats.filter((c) => c.status === 'active_human').length})`,
          },
          {
            key: 'open',
            label: `AI Bot (${chats.filter((c) => c.status === 'open').length})`,
          },
          {
            key: 'resolved',
            label: `Resolved (${chats.filter((c) => c.status === 'resolved').length})`,
          },
        ].map(({ key, label }) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border transition-colors ${
              filter === key
                ? 'border-[#2563EB] bg-[#2563EB] text-white'
                : 'border-[#E5E7EB] bg-white text-[#667085] hover:border-[#2563EB]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Conversation List */}
        <div className="lg:col-span-4 rounded-2xl border border-[#E5E7EB] bg-white overflow-hidden">
          <div className="border-b border-[#E5E7EB] bg-[#F5F7FA] px-4 py-3 text-xs font-bold uppercase tracking-wider text-[#667085]">
            Support Queue
          </div>
          <div className="divide-y divide-[#E5E7EB] max-h-[540px] overflow-y-auto">
            {loading ? (
              <p className="p-6 text-center text-xs text-[#667085]">Loading chats...</p>
            ) : filteredChats.length === 0 ? (
              <p className="p-6 text-center text-xs text-[#667085]">
                No support conversations yet.
              </p>
            ) : (
              filteredChats.map((c) => {
                const badge = STATUS_BADGES[c.status] || STATUS_BADGES.open
                const isSelected = activeChat?.sessionId === c.sessionId
                const preview = c.messages?.[c.messages.length - 1]?.text || ''
                return (
                  <button
                    key={c.sessionId}
                    type="button"
                    onClick={() => setSelectedSessionId(c.sessionId)}
                    className={`w-full text-left p-4 transition-colors ${
                      isSelected ? 'bg-blue-50/70' : 'hover:bg-[#F5F7FA]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-[#101828] truncate">
                        {c.customerName || 'Guest Visitor'}
                      </span>
                      <span
                        className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                    </div>
                    {c.customerEmail && (
                      <p className="text-[11px] text-[#667085] truncate">{c.customerEmail}</p>
                    )}
                    <p className="mt-1.5 text-xs text-[#667085] line-clamp-2">{preview}</p>
                  </button>
                )
              })
            )}
          </div>
        </div>

        {/* Active Chat Thread */}
        <div className="lg:col-span-8 rounded-2xl border border-[#E5E7EB] bg-white flex flex-col h-[590px] overflow-hidden">
          {activeChat ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] px-5 py-3.5">
                <div>
                  <h3 className="text-sm font-bold text-[#101828]">
                    {activeChat.customerName || 'Guest Visitor'}
                  </h3>
                  <p className="text-xs text-[#667085]">
                    {activeChat.customerEmail || 'Guest session'} · Mode:{' '}
                    <strong>{activeChat.mode === 'human' ? 'Human Support' : 'AI Assistant'}</strong>
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {activeChat.mode === 'human' && (
                    <button
                      type="button"
                      onClick={() => handleStatusChange('open', 'ai')}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E5E7EB] px-3 py-1.5 text-xs font-semibold text-[#101828] hover:border-[#2563EB]"
                    >
                      <Bot className="h-3.5 w-3.5 text-[#2563EB]" />
                      Return to AI
                    </button>
                  )}
                  {activeChat.status !== 'resolved' && (
                    <button
                      type="button"
                      onClick={() => handleStatusChange('resolved')}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-xs font-semibold text-[#16A34A] hover:bg-emerald-100"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Mark Resolved
                    </button>
                  )}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto bg-[#F5F7FA] p-5 space-y-3">
                {(activeChat.messages || []).map((m, i) => {
                  if (m.sender === 'system') {
                    return (
                      <div key={m.id || i} className="text-center">
                        <span className="inline-block rounded-full border border-[#E5E7EB] bg-white px-3 py-1 text-[11px] text-[#667085]">
                          {m.text}
                        </span>
                      </div>
                    )
                  }
                  const isStaff = m.sender === 'human' || m.sender === 'ai'
                  return (
                    <div
                      key={m.id || i}
                      className={`flex flex-col ${isStaff ? 'items-end' : 'items-start'}`}
                    >
                      <span className="mb-1 inline-flex items-center gap-1 text-[10px] font-semibold text-[#667085]">
                        {m.sender === 'human' && <Headset className="h-3 w-3 text-[#16A34A]" />}
                        {m.sender === 'ai' && <Bot className="h-3 w-3 text-[#2563EB]" />}
                        {m.senderName}
                      </span>
                      <div
                        className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed whitespace-pre-line ${
                          m.sender === 'human'
                            ? 'bg-[#101828] text-white rounded-br-sm'
                            : m.sender === 'ai'
                              ? 'bg-blue-50 border border-blue-200 text-[#101828] rounded-br-sm'
                              : 'bg-white border border-[#E5E7EB] text-[#101828] rounded-bl-sm'
                        }`}
                      >
                        {m.text}
                      </div>
                    </div>
                  )
                })}
              </div>

              <form
                onSubmit={handleSendReply}
                className="flex items-center gap-3 border-t border-[#E5E7EB] bg-white p-4"
              >
                <input
                  type="text"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Write a live human support reply..."
                  className="flex-1 rounded-xl border border-[#E5E7EB] bg-[#F5F7FA] px-4 py-2.5 text-sm outline-none focus:border-[#2563EB] focus:bg-white"
                />
                <button
                  type="submit"
                  disabled={sending || !replyText.trim()}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                  Send Reply
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center p-8 text-sm text-[#667085]">
              Select a conversation from the queue to view messages or reply live.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
