import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

export function CustomerProtectedRoute({ children }) {
  const { isAuthenticated, authLoading } = useAuth()
  const location = useLocation()

  if (authLoading) {
    return (
      <div className="min-h-[65vh] flex items-center justify-center bg-[#F5F7FA] px-4">
        <div className="rounded-2xl border border-[#E5E7EB] bg-white px-8 py-6 text-sm font-medium text-[#667085]">
          Verifying your NEXORA session...
        </div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  return children
}

export function GuestOnlyRoute({ children }) {
  const { isAuthenticated, authLoading } = useAuth()

  if (authLoading) {
    return (
      <div className="min-h-[65vh] flex items-center justify-center bg-[#F5F7FA] px-4">
        <div className="rounded-2xl border border-[#E5E7EB] bg-white px-8 py-6 text-sm font-medium text-[#667085]">
          Checking authentication state...
        </div>
      </div>
    )
  }

  if (isAuthenticated) {
    return <Navigate to="/account" replace />
  }

  return children
}

export function AdminProtectedRoute({ children }) {
  const { isAdminAuthenticated, adminAuthLoading } = useAuth()
  const location = useLocation()

  if (adminAuthLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F7FA] p-4">
        <div className="rounded-2xl border border-[#E5E7EB] bg-white px-8 py-6 text-sm font-medium text-[#667085]">
          Verifying administrator privileges...
        </div>
      </div>
    )
  }

  if (!isAdminAuthenticated) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />
  }

  return children
}

export function AdminGuestOnlyRoute({ children }) {
  const { isAdminAuthenticated, adminAuthLoading } = useAuth()

  if (adminAuthLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0F172A] p-4">
        <div className="rounded-2xl border border-slate-800 bg-white px-8 py-6 text-sm font-medium text-[#667085]">
          Checking administrator session...
        </div>
      </div>
    )
  }

  if (isAdminAuthenticated) {
    return <Navigate to="/admin" replace />
  }

  return children
}
