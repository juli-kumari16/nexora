import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  CheckCircle2,
  Package,
  ArrowRight,
  Truck,
  AlertTriangle,
  ShieldCheck,
  ShoppingBag,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { ordersApi, normalizeOrder } from '../services/api'
import { formatCurrency } from '../utils/formatters'

export default function OrderSuccess() {
  const { orderId } = useParams()
  const { getOrderById, isAuthenticated, authLoading } = useAuth()
  const cachedOrder = getOrderById(orderId)

  const [fetchedOrder, setFetchedOrder] = useState(null)
  const [loading, setLoading] = useState(Boolean(isAuthenticated && !cachedOrder))
  const [accessError, setAccessError] = useState('')

  useEffect(() => {
    if (authLoading || !isAuthenticated) return

    let active = true
    Promise.resolve()
      .then(() => ordersApi.getById(orderId))
      .then((res) => {
        if (!active) return
        if (res?.order) {
          setFetchedOrder(normalizeOrder(res.order))
          setAccessError('')
        } else {
          setFetchedOrder(null)
          setAccessError('Order could not be found.')
        }
      })
      .catch((err) => {
        if (!active) return
        setFetchedOrder(null)
        setAccessError(err.message || 'Order not found or you are not authorized to view it.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [orderId, isAuthenticated, authLoading])

  const order = isAuthenticated ? fetchedOrder || cachedOrder : null
  const isUnpaidOnlineOrder =
    order &&
    order.paymentGateway === 'razorpay' &&
    (!order.paymentVerified || order.paymentStatus !== 'Paid')

  if (loading || authLoading) {
    return (
      <div className="bg-[#F5F7FA] min-h-[75vh] py-16 px-4">
        <div className="mx-auto max-w-xl rounded-3xl border border-[#E5E7EB] bg-white p-10 text-center text-sm text-[#667085]">
          Verifying your order confirmation...
        </div>
      </div>
    )
  }

  if (!order || accessError || isUnpaidOnlineOrder) {
    return (
      <div className="bg-[#F5F7FA] min-h-[75vh] py-12 sm:py-16 px-4">
        <div className="mx-auto max-w-xl">
          <div className="rounded-3xl border border-[#E5E7EB] bg-white p-8 sm:p-10 text-center space-y-4">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-50 text-amber-600">
              <AlertTriangle className="h-8 w-8" />
            </div>
            <h1 className="text-2xl font-extrabold text-[#101828]">
              {isUnpaidOnlineOrder ? 'Payment Pending Verification' : 'Order Not Verified'}
            </h1>
            <p className="text-sm text-[#667085]">
              {isUnpaidOnlineOrder
                ? `Order ${order.id} has not completed Razorpay payment verification yet.`
                : !isAuthenticated
                  ? 'Please sign in to view your verified order confirmation.'
                  : accessError || `We could not find a confirmed order matching "${orderId}".`}
            </p>
            <div className="pt-2 flex flex-wrap justify-center gap-3">
              {isUnpaidOnlineOrder ? (
                <Link
                  to="/checkout"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
                >
                  Complete Payment
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <Link
                  to={isAuthenticated ? '/orders' : '/login'}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
                >
                  {isAuthenticated ? 'Go to My Orders' : 'Sign In'}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-6 py-3 text-sm font-semibold text-[#101828] hover:bg-[#F5F7FA]"
              >
                <ShoppingBag className="h-4 w-4" />
                Browse Shop
              </Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const isPaidOnline = order.paymentGateway === 'razorpay' || order.paymentStatus === 'Paid'

  return (
    <div className="bg-[#F5F7FA] min-h-[75vh] py-12 sm:py-16 px-4">
      <div className="mx-auto max-w-2xl">
        <div className="rounded-3xl border border-[#E5E7EB] bg-white p-8 sm:p-10 shadow-sm">
          <div className="text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-50 text-[#16A34A]">
              <CheckCircle2 className="h-9 w-9" />
            </div>

            <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-green-50 px-3 py-1 text-xs font-bold text-[#16A34A]">
              <ShieldCheck className="h-3.5 w-3.5" />
              {isPaidOnline ? 'Payment Successful' : 'Order Confirmed (COD)'}
            </span>

            <h1 className="mt-3 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#101828]">
              Order Confirmed!
            </h1>
            <p className="mt-2 text-sm text-[#667085]">
              Thank you for shopping with NEXORA. A confirmation has been recorded under{' '}
              <span className="font-semibold text-[#101828]">{order.email}</span>.
            </p>

            <div className="mt-5 flex flex-wrap justify-center gap-2.5">
              <div className="inline-flex items-center gap-2 rounded-xl border border-[#E5E7EB] bg-[#F5F7FA] px-4 py-2 text-sm">
                <span className="text-[#667085]">Order ID:</span>
                <span className="font-mono font-bold text-[#101828]">{order.id}</span>
              </div>
              {order.razorpayPaymentId && (
                <div className="inline-flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 px-4 py-2 text-sm">
                  <span className="text-green-700">Payment ID:</span>
                  <span className="font-mono font-bold text-green-900">
                    {order.razorpayPaymentId}
                  </span>
                </div>
              )}
              {order.upiId && (
                <div className="inline-flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 px-4 py-2 text-sm">
                  <span className="text-green-700">UPI ID:</span>
                  <span className="font-mono font-bold text-green-900">{order.upiId}</span>
                </div>
              )}
            </div>
          </div>

          <div className="mt-8 rounded-2xl border border-[#E5E7EB] bg-[#F5F7FA] p-5 text-left space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-xs text-[#667085]">Delivery Address</p>
                <p className="font-semibold text-[#101828] mt-0.5">{order.customerName}</p>
                <p className="text-xs text-[#667085] leading-relaxed">
                  {order.address?.addressLine}, {order.address?.city}, {order.address?.state}{' '}
                  {order.address?.pinCode}
                </p>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#667085]">Payment Method</span>
                  <span className="font-semibold text-[#101828]">{order.paymentMethod}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#667085]">Payment Status</span>
                  <span
                    className={`font-bold ${
                      order.paymentStatus === 'Paid' ? 'text-[#16A34A]' : 'text-[#2563EB]'
                    }`}
                  >
                    {order.paymentStatus === 'Paid'
                      ? 'Successful (Paid)'
                      : order.paymentStatus || 'Pending'}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#667085]">Amount</span>
                  <span className="text-sm font-extrabold text-[#101828]">
                    {formatCurrency(order.total)}
                  </span>
                </div>
              </div>
            </div>

            {order.items?.length > 0 && (
              <div className="pt-3 border-t border-[#E5E7EB]">
                <p className="text-xs font-bold uppercase tracking-wider text-[#667085] mb-2">
                  Ordered Items
                </p>
                <div className="space-y-2">
                  {order.items.map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between text-xs">
                      <span className="text-[#101828] font-medium truncate pr-3">
                        {item.name} ({item.color}
                        {item.variant ? ` · ${item.variant}` : ''}) × {item.quantity}
                      </span>
                      <span className="font-bold text-[#101828] shrink-0">
                        {formatCurrency(item.lineTotal || item.price * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-3 border-t border-[#E5E7EB] flex items-center gap-2 text-xs text-[#667085]">
              <Truck className="h-4 w-4 text-[#2563EB]" />
              Estimated delivery in <strong className="text-[#101828]">2-4 business days</strong>
            </div>
          </div>

          <div className="mt-8 flex flex-col sm:flex-row justify-center gap-3">
            <Link
              to="/orders"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors"
            >
              <Package className="h-4 w-4" />
              My Orders
            </Link>
            <Link
              to={`/track-order/${encodeURIComponent(order.id)}`}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-6 py-3 text-sm font-semibold text-[#101828] hover:bg-[#F5F7FA] transition-colors"
            >
              Track Order
            </Link>
            <Link
              to="/shop"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-6 py-3 text-sm font-semibold text-[#101828] hover:bg-[#F5F7FA] transition-colors"
            >
              Continue Shopping
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
