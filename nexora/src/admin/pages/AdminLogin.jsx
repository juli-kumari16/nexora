import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Lock, Mail, ShieldCheck, ArrowRight } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'

export default function AdminLogin() {
  const navigate = useNavigate()
  const location = useLocation()
  const { isAdminAuthenticated, adminAuthLoading, adminLogin } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (!adminAuthLoading && isAdminAuthenticated) {
    const target = location.state?.from?.pathname?.startsWith('/admin')
      ? location.state.from.pathname
      : '/admin'
    return <Navigate to={target} replace />
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid administrator email.')
      return
    }
    if (!password) {
      setError('Administrator password is required.')
      return
    }

    setError('')
    setSubmitting(true)
    try {
      await adminLogin({ email: email.trim(), password })
      const target = location.state?.from?.pathname?.startsWith('/admin')
        ? location.state.from.pathname
        : '/admin'
      navigate(target, { replace: true })
    } catch (err) {
      setError(err.message || 'Invalid administrator credentials.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0F172A] px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-white p-7 sm:p-8 shadow-2xl">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[#101828] text-white">
            <ShieldCheck className="h-6 w-6 text-[#2563EB]" />
          </div>
          <span className="text-[11px] font-bold uppercase tracking-widest text-[#2563EB]">
            Restricted Admin Portal
          </span>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[#101828]">
            NEXORA Admin Login
          </h1>
          <p className="mt-1 text-xs text-[#667085]">
            Separate administrator authentication. Customer accounts cannot access this portal.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#101828] mb-1">
              Administrator Email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#667085]" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@company.com"
                autoComplete="email"
                className="w-full rounded-xl border border-[#E5E7EB] bg-[#F5F7FA] py-2.5 pl-10 pr-4 text-sm text-[#101828] outline-none focus:border-[#2563EB] focus:bg-white"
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
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter administrator password"
                autoComplete="current-password"
                className="w-full rounded-xl border border-[#E5E7EB] bg-[#F5F7FA] py-2.5 pl-10 pr-10 text-sm text-[#101828] outline-none focus:border-[#2563EB] focus:bg-white"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#667085] hover:text-[#101828]"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {error && <p className="text-xs font-medium text-[#EF4444]">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#101828] py-3 text-sm font-semibold text-white hover:bg-[#2563EB] transition-colors disabled:opacity-60"
          >
            <span>{submitting ? 'Authenticating...' : 'Sign In to Admin Panel'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="mt-6 space-y-2 border-t border-[#E5E7EB] pt-4 text-center text-xs text-[#667085]">
          <p>
            New store administrator?{' '}
            <Link to="/admin/register" className="font-semibold text-[#2563EB] hover:underline">
              Create Admin Account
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
