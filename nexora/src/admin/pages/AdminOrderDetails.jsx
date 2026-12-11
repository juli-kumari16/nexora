import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, MapPin, CreditCard, Package } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { adminApi, normalizeOrder } from '../../services/api'
import { ORDER_STATUS_STEPS } from '../../utils/storeHelpers'
import { formatCurrency, formatDate } from '../../utils/formatters'
import ProductImage from '../../components/common/ProductImage'

export default function AdminOrderDetails() {
  const { orderId } = useParams()
  const { getAdminOrderById, updateOrderStatus } = useAuth()
  const contextOrder = getAdminOrderById(orderId)

  const [fetchedOrder, setFetchedOrder] = useState(null)
  const [loading, setLoading] = useState(!contextOrder)

  useEffect(() => {
    let active = true
    Promise.resolve()
      .then(() => adminApi.getOrderById(orderId))
      .then((res) => {
        if (active && res?.order) setFetchedOrder(normalizeOrder(res.order))
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [orderId])

  const order = fetchedOrder || contextOrder

  if (loading && !order) {
    return (
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-10 text-center text-sm text-[#667085]">
        Loading order details...
      </div>
    )
  }

  if (!order) {
    return (
      <div className="max-w-xl rounded-2xl border border-[#E5E7EB] bg-white p-8 text-center space-y-4">
        <h2 className="text-xl font-bold text-[#101828]">Order Not Found</h2>
        <p className="text-sm text-[#667085]">
          No order found matching &ldquo;{orderId}&rdquo;.
        </p>
        <Link
          to="/admin/orders"
          className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Orders
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            to="/admin/orders"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:underline mb-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Orders
          </Link>
          <h2 className="text-2xl font-extrabold tracking-tight text-[#101828] font-mono">
            Order {order.id}
          </h2>
          <p className="text-xs text-[#667085] mt-0.5">
            Placed on {formatDate(order.date)} · {order.items?.length || 0} item(s)
          </p>
        </div>

        <div className="flex items-center gap-3">
          <label className="text-xs font-semibold text-[#667085]">Status:</label>
          <select
            value={order.status}
            onChange={(e) => updateOrderStatus(order.id, e.target.value)}
            aria-label={`Update status for ${order.id}`}
            className="rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2 text-xs font-bold text-[#101828] outline-none focus:border-[#2563EB]"
          >
            {[...ORDER_STATUS_STEPS, 'Cancelled'].map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Order Items */}
        <div className="lg:col-span-7 rounded-2xl border border-[#E5E7EB] bg-white p-6 space-y-4">
          <h3 className="text-sm font-bold uppercase tracking-wider text-[#101828] flex items-center gap-2">
            <Package className="h-4 w-4 text-[#2563EB]" />
            Ordered Items
          </h3>

          <div className="divide-y divide-[#E5E7EB]">
            {(order.items || []).map((item, idx) => (
              <div key={idx} className="py-3 flex items-center gap-3">
                <ProductImage
                  src={item.image}
                  alt={item.name}
                  className="h-14 w-14 rounded-lg p-1.5 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-[#101828] truncate">
                    {item.name}
                  </p>
                  <p className="text-xs text-[#667085]">
                    Qty: {item.quantity} · {item.color}
                    {item.variant ? ` · ${item.variant}` : ''}
                  </p>
                </div>
                <span className="text-sm font-bold text-[#101828]">
                  {formatCurrency((item.price || 0) * (item.quantity || 1))}
                </span>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-[#E5E7EB] space-y-2 text-sm">
            <div className="flex justify-between text-[#667085]">
              <span>Subtotal</span>
              <span>{formatCurrency(order.subtotal ?? order.total)}</span>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between text-[#16A34A]">
                <span>Discount ({order.couponCode || 'Promo'})</span>
                <span>-{formatCurrency(order.discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#667085]">
              <span>Shipping</span>
              <span>{order.shipping === 0 ? 'FREE' : formatCurrency(order.shipping || 0)}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-[#E5E7EB] text-base font-extrabold text-[#101828]">
              <span>Order Total</span>
              <span>{formatCurrency(order.total)}</span>
            </div>
          </div>
        </div>

        {/* Customer & Shipping */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#101828] flex items-center gap-2">
              <MapPin className="h-4 w-4 text-[#2563EB]" />
              Customer & Delivery
            </h3>
            <div className="text-sm text-[#667085] space-y-1">
              <p className="font-bold text-[#101828]">{order.customerName}</p>
              <p>{order.email}</p>
              {order.phone && <p>{order.phone}</p>}
              <p className="pt-2 text-xs leading-relaxed">
                {order.address?.addressLine}, {order.address?.city}, {order.address?.state}{' '}
                {order.address?.pinCode}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#101828] flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-[#2563EB]" />
              Payment Details
            </h3>
            <div className="text-sm space-y-1.5">
              <div className="flex justify-between">
                <span className="text-[#667085]">Method</span>
                <span className="font-semibold text-[#101828]">{order.paymentMethod}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#667085]">Payment Status</span>
                <span
                  className={`font-semibold ${
                    order.paymentStatus === 'Paid'
                      ? 'text-[#16A34A]'
                      : order.paymentStatus === 'Failed'
                        ? 'text-[#EF4444]'
                        : 'text-amber-600'
                  }`}
                >
                  {order.paymentStatus || 'Pending'}
                </span>
              </div>
              {order.upiId && (
                <div className="flex justify-between gap-2">
                  <span className="text-[#667085]">UPI ID</span>
                  <span className="font-mono text-xs font-semibold text-[#101828] break-all">
                    {order.upiId}
                  </span>
                </div>
              )}
              {order.razorpayOrderId && (
                <div className="flex justify-between gap-2">
                  <span className="text-[#667085]">Razorpay Order ID</span>
                  <span className="font-mono text-xs font-semibold text-[#101828] break-all">
                    {order.razorpayOrderId}
                  </span>
                </div>
              )}
              {order.razorpayPaymentId && (
                <div className="flex justify-between gap-2">
                  <span className="text-[#667085]">Razorpay Payment ID</span>
                  <span className="font-mono text-xs font-semibold text-[#16A34A] break-all">
                    {order.razorpayPaymentId}
                  </span>
                </div>
              )}
              {order.failureReason && order.paymentStatus === 'Failed' && (
                <div className="flex justify-between gap-2">
                  <span className="text-[#667085]">Failure Reason</span>
                  <span className="text-xs font-medium text-[#EF4444] text-right">
                    {order.failureReason}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
