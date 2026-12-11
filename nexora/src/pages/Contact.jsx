import { useState } from 'react'
import { Mail, Phone, MapPin, Clock, Send, CheckCircle2 } from 'lucide-react'
import Breadcrumbs from '../components/common/Breadcrumbs'
import { useToast } from '../context/ToastContext'

export default function Contact() {
  const { showToast } = useToast()
  const [form, setForm] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  })
  const [submitted, setSubmitted] = useState(false)

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      showToast('Please fill in your name, email, and message', 'error')
      return
    }
    setSubmitted(true)
    showToast('Message sent! Our support team will reply within 24 hours.', 'success')
  }

  return (
    <div className="bg-[#F5F7FA] min-h-screen py-8 sm:py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs items={[{ label: 'Contact Us' }]} />

        <div className="mt-4 mb-10 max-w-2xl">
          <h1 className="text-3xl font-extrabold tracking-tight text-[#101828]">
            Get in Touch
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#667085]">
            Have a question about compatibility, bulk business orders, or warranty coverage? Reach our team anytime.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Contact Info Cards */}
          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
            {[
              {
                icon: Mail,
                title: 'Email Support',
                detail: 'support@nexora.tech',
                sub: 'Average response under 4 hours',
              },
              {
                icon: Phone,
                title: 'Toll-Free Helpline',
                detail: '+91 1800-209-6396',
                sub: 'Order assistance & tech advice',
              },
              {
                icon: MapPin,
                title: 'NEXORA Experience Hub',
                detail: '100 Feet Road, Indiranagar, Bengaluru 560038',
                sub: 'Flagship showroom & pickup desk',
              },
              {
                icon: Clock,
                title: 'Support Hours',
                detail: 'Monday – Saturday, 9:00 AM – 8:00 PM IST',
                sub: '24/7 automated order tracking online',
              },
            ].map(({ icon: Icon, title, detail, sub }) => (
              <div
                key={title}
                className="rounded-2xl border border-[#E5E7EB] bg-white p-5 flex items-start gap-4"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB] shrink-0">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#101828]">{title}</h2>
                  <p className="text-sm font-medium text-[#101828] mt-0.5">{detail}</p>
                  <p className="text-xs text-[#667085] mt-0.5">{sub}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Contact Form */}
          <div className="lg:col-span-7 rounded-2xl border border-[#E5E7EB] bg-white p-6 sm:p-8">
            {submitted ? (
              <div className="py-10 text-center">
                <CheckCircle2 className="mx-auto h-12 w-12 text-[#16A34A] mb-3" />
                <h2 className="text-xl font-bold text-[#101828]">
                  Message Received!
                </h2>
                <p className="mt-2 text-sm text-[#667085] max-w-md mx-auto">
                  Thank you, {form.name}. A NEXORA specialist has logged your ticket and will respond to {form.email} shortly.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(false)
                    setForm({ name: '', email: '', subject: '', message: '' })
                  }}
                  className="mt-6 rounded-xl bg-[#2563EB] px-6 py-2.5 text-sm font-semibold text-white"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <h2 className="text-lg font-bold text-[#101828]">Send us a Message</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#101828] mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder="Your name"
                      className="w-full rounded-xl border border-[#E5E7EB] bg-[#F5F7FA] px-3.5 py-2.5 text-sm outline-none focus:border-[#2563EB] focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#101828] mb-1">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="you@example.com"
                      className="w-full rounded-xl border border-[#E5E7EB] bg-[#F5F7FA] px-3.5 py-2.5 text-sm outline-none focus:border-[#2563EB] focus:bg-white"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#101828] mb-1">
                    Subject
                  </label>
                  <input
                    type="text"
                    value={form.subject}
                    onChange={(e) => setForm({ ...form, subject: e.target.value })}
                    placeholder="Order inquiry, product advice, corporate quote..."
                    className="w-full rounded-xl border border-[#E5E7EB] bg-[#F5F7FA] px-3.5 py-2.5 text-sm outline-none focus:border-[#2563EB] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#101828] mb-1">
                    Message *
                  </label>
                  <textarea
                    required
                    rows={5}
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    placeholder="How can we help you today?"
                    className="w-full rounded-xl border border-[#E5E7EB] bg-[#F5F7FA] px-3.5 py-2.5 text-sm outline-none focus:border-[#2563EB] focus:bg-white"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
                >
                  <Send className="h-4 w-4" />
                  Submit Message
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
