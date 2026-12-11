import { useEffect, useState } from 'react'
import { Plus, Trash2, Ticket } from 'lucide-react'
import { adminApi } from '../../services/api'
import { useToast } from '../../context/ToastContext'
import { formatCurrency } from '../../utils/formatters'

export default function AdminCoupons() {
  const { showToast } = useToast()
  const [coupons, setCoupons] = useState([])
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState({
    code: '',
    type: 'percent',
    value: '10',
    minOrder: '999',
    maxDiscount: '5000',
    label: '',
  })

  const fetchCoupons = () =>
    adminApi
      .getCoupons()
      .then((res) => setCoupons(res.coupons || []))
      .catch((err) => showToast(err.message || 'Failed to load coupons', 'error'))

  useEffect(() => {
    let active = true
    Promise.resolve()
      .then(() => adminApi.getCoupons())
      .then((res) => {
        if (active) setCoupons(res.coupons || [])
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const handleCreate = async (e) => {
    e.preventDefault()
    if (!form.code.trim()) return
    try {
      await adminApi.createCoupon({
        code: form.code.trim().toUpperCase(),
        type: form.type,
        value: Number(form.value) || 0,
        minOrder: Number(form.minOrder) || 0,
        maxDiscount: form.maxDiscount ? Number(form.maxDiscount) : null,
        label: form.label.trim() || `${form.code.trim().toUpperCase()} discount`,
      })
      showToast(`Coupon ${form.code.trim().toUpperCase()} created`, 'success')
      setForm({ code: '', type: 'percent', value: '10', minOrder: '999', maxDiscount: '5000', label: '' })
      await fetchCoupons()
    } catch (err) {
      showToast(err.message || 'Failed to create coupon', 'error')
    }
  }

  const handleToggle = async (coupon) => {
    try {
      await adminApi.updateCoupon(coupon.id || coupon._id, { isActive: !coupon.isActive })
      showToast(`Coupon ${coupon.code} updated`, 'success')
      await fetchCoupons()
    } catch (err) {
      showToast(err.message || 'Failed to update coupon', 'error')
    }
  }

  const handleDelete = async (coupon) => {
    try {
      await adminApi.deleteCoupon(coupon.id || coupon._id)
      showToast(`Coupon ${coupon.code} deleted`, 'info')
      await fetchCoupons()
    } catch (err) {
      showToast(err.message || 'Failed to delete coupon', 'error')
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold tracking-tight text-[#101828]">
          Coupons & Promo Codes
        </h2>
        <p className="text-sm text-[#667085]">
          Create and manage active storefront discount codes backed by MongoDB.
        </p>
      </div>

      <form
        onSubmit={handleCreate}
        className="rounded-2xl border border-[#E5E7EB] bg-white p-5 grid grid-cols-1 sm:grid-cols-6 gap-3 items-end"
      >
        <div>
          <label className="block text-xs font-semibold text-[#101828] mb-1">Code *</label>
          <input
            type="text"
            required
            placeholder="SAVE20"
            value={form.code}
            onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
            className="w-full rounded-xl border border-[#E5E7EB] bg-[#F5F7FA] px-3 py-2 text-sm font-mono uppercase"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#101828] mb-1">Type</label>
          <select
            value={form.type}
            onChange={(e) => setForm({ ...form, type: e.target.value })}
            className="w-full rounded-xl border border-[#E5E7EB] bg-[#F5F7FA] px-3 py-2 text-sm"
          >
            <option value="percent">Percent (%)</option>
            <option value="flat">Flat (₹)</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#101828] mb-1">Value *</label>
          <input
            type="number"
            required
            min={1}
            value={form.value}
            onChange={(e) => setForm({ ...form, value: e.target.value })}
            className="w-full rounded-xl border border-[#E5E7EB] bg-[#F5F7FA] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#101828] mb-1">Min Order (₹)</label>
          <input
            type="number"
            min={0}
            value={form.minOrder}
            onChange={(e) => setForm({ ...form, minOrder: e.target.value })}
            className="w-full rounded-xl border border-[#E5E7EB] bg-[#F5F7FA] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#101828] mb-1">Label</label>
          <input
            type="text"
            placeholder="20% Festive Off"
            value={form.label}
            onChange={(e) => setForm({ ...form, label: e.target.value })}
            className="w-full rounded-xl border border-[#E5E7EB] bg-[#F5F7FA] px-3 py-2 text-sm"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
        >
          <Plus className="h-4 w-4" />
          Add Coupon
        </button>
      </form>

      <div className="rounded-2xl border border-[#E5E7EB] bg-white overflow-x-auto">
        <table className="w-full text-left text-sm min-w-[680px]">
          <thead>
            <tr className="border-b border-[#E5E7EB] bg-[#F5F7FA] text-xs font-bold uppercase text-[#667085]">
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3">Discount</th>
              <th className="px-4 py-3">Min Order</th>
              <th className="px-4 py-3">Uses</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB]">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-sm text-[#667085]">
                  Loading coupons...
                </td>
              </tr>
            ) : coupons.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-sm text-[#667085]">
                  No coupons configured yet.
                </td>
              </tr>
            ) : (
              coupons.map((c) => (
                <tr key={c.id || c._id} className="hover:bg-[#F5F7FA]/60">
                  <td className="px-4 py-3.5">
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-[#101828]">
                      <Ticket className="h-3.5 w-3.5 text-[#2563EB]" />
                      {c.code}
                    </span>
                    {c.label && <p className="text-xs text-[#667085] mt-0.5">{c.label}</p>}
                  </td>
                  <td className="px-4 py-3.5 font-semibold text-[#101828]">
                    {c.type === 'percent' ? `${c.value}% OFF` : `${formatCurrency(c.value)} OFF`}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-[#667085]">
                    {formatCurrency(c.minOrder || 0)}
                  </td>
                  <td className="px-4 py-3.5 text-xs font-semibold text-[#101828]">
                    {c.usedCount || 0}
                  </td>
                  <td className="px-4 py-3.5">
                    <button
                      type="button"
                      onClick={() => handleToggle(c)}
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        c.isActive
                          ? 'bg-green-50 text-[#16A34A]'
                          : 'bg-slate-100 text-[#667085]'
                      }`}
                    >
                      {c.isActive ? 'Active' : 'Paused'}
                    </button>
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleDelete(c)}
                      aria-label={`Delete ${c.code}`}
                      className="rounded-lg p-1.5 text-[#667085] hover:bg-red-50 hover:text-[#EF4444]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
