import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Eye,
  EyeOff,
  User,
  Mail,
  Phone,
  Lock,
  KeyRound,
  ShieldPlus,
  ArrowRight,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'

export default function AdminRegister() {
  const navigate = useNavigate()
  const { adminRegister } = useAuth()

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    adminKey: '',
  })
  const [showPwd, setShowPwd] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.name.trim() || form.name.trim().length < 2) {
      setError('Full name is required (min 2 characters).')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError('Please enter a valid administrator email address.')
      return
    }
    if (!/^[+\d\s()-]{7,20}$/.test(form.phone.trim())) {
      setError('Please enter a valid phone number.')
      return
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.')
      return
    }
    if (!form.adminKey.trim()) {
      setError('Admin Invite Key is required.')
      return
    }

    setError('')
    setSubmitting(true)
    try {
      await adminRegister({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
        confirmPassword: form.confirmPassword,
        adminKey: form.adminKey.trim(),
      })
      navigate('/admin', { replace: true })
    } catch (err) {
      setError(err.message || 'Unable to create admin account.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0F172A] px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-white p-7 sm:p-8 shadow-2xl">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[#101828] text-white">
            <ShieldPlus className="h-6 w-6 text-[#2563EB]" />
          </div>
          <span className="text-[11px] font-bold uppercase tracking-widest text-[#2563EB]">
            Restricted Admin Portal
          </span>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[#101828]">
            Create Admin Account
          </h1>
          <p className="mt-1 text-xs text-[#667085]">
            Register a store administrator with your server Admin Invite Key.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-[#101828] mb-1">
              Full Name
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#667085]" />
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Store Manager"
                className="w-full rounded-xl border border-[#E5E7EB] bg-[#F5F7FA] py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[#2563EB] focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#101828] mb-1">
              Administrator Email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#667085]" />
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="admin@company.com"
                autoComplete="email"
                className="w-full rounded-xl border border-[#E5E7EB] bg-[#F5F7FA] py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[#2563EB] focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#101828] mb-1">
              Phone Number
            </label>
            <div className="relative">
              <Phone className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#667085]" />
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+91 98200 00001"
                className="w-full rounded-xl border border-[#E5E7EB] bg-[#F5F7FA] py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[#2563EB] focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#101828] mb-1">
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#667085]" />
              <input
                type={showPwd ? 'text' : 'password'}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Min 6 characters"
                autoComplete="new-password"
                className="w-full rounded-xl border border-[#E5E7EB] bg-[#F5F7FA] py-2.5 pl-10 pr-10 text-sm outline-none focus:border-[#2563EB] focus:bg-white"
              />
              <button
                type="button"
                onClick={() => setShowPwd(!showPwd)}
                aria-label={showPwd ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#667085]"
              >
                {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#101828] mb-1">
              Confirm Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#667085]" />
              <input
                type={showPwd ? 'text' : 'password'}
                value={form.confirmPassword}
                onChange={(e) =>
                  setForm({ ...form, confirmPassword: e.target.value })
                }
                placeholder="Re-enter password"
                autoComplete="new-password"
                className="w-full rounded-xl border border-[#E5E7EB] bg-[#F5F7FA] py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[#2563EB] focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#101828] mb-1">
              Admin Invite Key
            </label>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#667085]" />
              <input
                type="password"
                value={form.adminKey}
                onChange={(e) => setForm({ ...form, adminKey: e.target.value })}
                placeholder="ADMIN_REGISTRATION_KEY from backend/.env"
                className="w-full rounded-xl border border-[#E5E7EB] bg-[#F5F7FA] py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[#2563EB] focus:bg-white"
              />
            </div>
          </div>

          {error && <p className="text-xs font-medium text-[#EF4444]">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#101828] py-3 text-sm font-semibold text-white hover:bg-[#2563EB] transition-colors disabled:opacity-60"
          >
            <span>{submitting ? 'Creating Admin...' : 'Create Admin Account'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="mt-6 space-y-2 border-t border-[#E5E7EB] pt-4 text-center text-xs text-[#667085]">
          <p>
            Already have an admin account?{' '}
            <Link to="/admin/login" className="font-semibold text-[#2563EB] hover:underline">
              Admin Sign In
            </Link>
          </p>
          <p>
            <Link to="/" className="text-[#667085] hover:text-[#101828]">
              ← Return to Storefront
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
