import { Link } from 'react-router-dom'
import { ShieldAlert, ArrowLeft, LogIn } from 'lucide-react'

export default function AdminUnauthorized() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F5F7FA] px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-[#E5E7EB] bg-white p-8 text-center shadow-sm">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-[#EF4444]">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <span className="text-xs font-bold uppercase tracking-widest text-[#EF4444]">
          403 Unauthorized
        </span>
        <h1 className="mt-1 text-2xl font-extrabold text-[#101828]">
          Administrator Access Required
        </h1>
        <p className="mt-2 text-sm text-[#667085] leading-relaxed">
          Customer accounts do not have access to the NEXORA Admin Panel.
        </p>

        <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            to="/"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Storefront
          </Link>
          <Link
            to="/admin/login"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#E5E7EB] bg-[#F5F7FA] px-5 py-2.5 text-sm font-semibold text-[#101828] hover:border-[#2563EB]"
          >
            <LogIn className="h-4 w-4" />
            Admin Sign In
          </Link>
        </div>
      </div>
    </div>
  )
}
