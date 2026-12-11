import { Link } from 'react-router-dom'
import { Eye } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { ORDER_STATUS_STEPS } from '../../utils/storeHelpers'
import { formatCurrency, formatDate } from '../../utils/formatters'

export default function AdminOrders() {
  const { adminOrders: orders, updateOrderStatus } = useAuth()

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold tracking-tight text-[#101828]">
          Order Management
        </h2>
        <p className="text-sm text-[#667085]">
          Inspect customer orders and update fulfillment status (synced live with Order Tracking).
        </p>
      </div>

      <div className="rounded-2xl border border-[#E5E7EB] bg-white overflow-x-auto">
        <table className="w-full text-left text-sm min-w-[740px]">
          <thead>
            <tr className="border-b border-[#E5E7EB] bg-[#F5F7FA] text-xs font-bold uppercase text-[#667085]">
              <th className="px-4 py-3">Order ID</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Payment</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Amount</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB]">
            {orders.map((order) => (
              <tr key={order.id} className="hover:bg-[#F5F7FA]/60">
                <td className="px-4 py-3.5 font-mono text-xs font-bold text-[#101828]">
                  {order.id}
                </td>
                <td className="px-4 py-3.5">
                  <p className="font-semibold text-[#101828]">{order.customerName}</p>
                  <p className="text-xs text-[#667085]">{order.email}</p>
                </td>
                <td className="px-4 py-3.5">
                  <span
                    className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      order.paymentStatus === 'Paid'
                        ? 'bg-green-50 text-[#16A34A]'
                        : order.paymentStatus === 'Failed'
                          ? 'bg-red-50 text-[#EF4444]'
                          : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {order.paymentStatus || 'Pending'}
                  </span>
                  <p className="mt-0.5 text-[11px] text-[#667085] font-mono">
                    {order.razorpayPaymentId || order.paymentMethod}
                  </p>
                </td>
                <td className="px-4 py-3.5 text-xs text-[#667085]">
                  {formatDate(order.date)}
                </td>
                <td className="px-4 py-3.5 font-bold text-[#101828]">
                  {formatCurrency(order.total)}
                </td>
                <td className="px-4 py-3.5">
                  <select
                    value={order.status}
                    onChange={(e) => updateOrderStatus(order.id, e.target.value)}
                    aria-label={`Update status for ${order.id}`}
                    className="rounded-lg border border-[#E5E7EB] bg-[#F5F7FA] px-2.5 py-1.5 text-xs font-semibold text-[#101828] outline-none focus:border-[#2563EB]"
                  >
                    {[...ORDER_STATUS_STEPS, 'Cancelled'].map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="px-4 py-3.5 text-right">
                  <Link
                    to={`/admin/orders/${encodeURIComponent(order.id)}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] px-3 py-1.5 text-xs font-semibold text-[#101828] hover:border-[#2563EB] hover:text-[#2563EB]"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    View
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
