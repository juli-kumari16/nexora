import { useState } from 'react'
import { Mail, CheckCircle2, ArrowRight } from 'lucide-react'
import { useToast } from '../../context/ToastContext'

export default function NewsletterSection() {
  const { showToast } = useToast()
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [subscribed, setSubscribed] = useState(false)

  const handleSubmit = (e) => {
    e.preventDefault()
    const trimmed = email.trim()
    const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)
    if (!valid) {
      setError('Please enter a valid email address.')
      return
    }
    setError('')
    try {
      const existing = JSON.parse(localStorage.getItem('nexora_newsletter_v1') || '[]')
      if (!existing.includes(trimmed)) {
        localStorage.setItem('nexora_newsletter_v1', JSON.stringify([...existing, trimmed]))
      }
    } catch {
      // Ignore localStorage error
    }
    setSubscribed(true)
    setEmail('')
    showToast('Subscribed to NEXORA tech updates!', 'success')
  }

  return (
    <section className="py-12 sm:py-16 bg-[#F5F7FA] border-t border-[#E5E7EB]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-[#E5E7EB] bg-white px-6 py-10 sm:px-12 sm:py-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8 shadow-sm">
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#2563EB] mb-2">
              <Mail className="h-3.5 w-3.5" />
              Weekly Tech Brief
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#101828] mb-2">
              Stay Ahead of the Tech
            </h2>
            <p className="text-sm sm:text-base text-[#667085]">
              Get updates about new arrivals, exclusive offers, and the latest gadgets.
            </p>
          </div>

          <div className="w-full lg:max-w-md">
            {subscribed ? (
              <div className="flex items-center gap-3 rounded-xl border border-[#16A34A]/30 bg-green-50 px-4 py-3.5 text-sm font-medium text-[#16A34A]">
                <CheckCircle2 className="h-5 w-5 shrink-0" />
                <span>
                  You&rsquo;re on the list! Use code <strong>NEXORA10</strong> for 10% off your next order.
                </span>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value)
                      if (error) setError('')
                    }}
                    placeholder="Enter your email address"
                    aria-label="Email address"
                    className={`flex-1 rounded-xl border bg-[#F5F7FA] px-4 py-3 text-sm text-[#101828] placeholder-[#667085] outline-none transition-all focus:bg-white focus:ring-2 ${
                      error
                        ? 'border-[#EF4444] focus:border-[#EF4444] focus:ring-[#EF4444]/15'
                        : 'border-[#E5E7EB] focus:border-[#2563EB] focus:ring-[#2563EB]/15'
                    }`}
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors shrink-0"
                  >
                    <span>Subscribe</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
                {error && <p className="mt-2 text-xs font-medium text-[#EF4444]">{error}</p>}
                <p className="mt-2 text-[11px] text-[#667085]">
                  Zero spam. Unsubscribe anytime in one click.
                </p>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
