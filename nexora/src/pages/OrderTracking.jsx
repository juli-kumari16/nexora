import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Search, PackageCheck, Check, MapPin, Truck } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { ORDER_STATUS_STEPS } from '../utils/storeHelpers'
import Breadcrumbs from '../components/common/Breadcrumbs'
import ProductImage from '../components/common/ProductImage'
import { formatCurrency, formatDate } from '../utils/formatters'

function OrderTrackingContent({ paramOrderId }) {
  const navigate = useNavigate()
  const { orders, authLoading, isAuthenticated, getOrderById, trackOrder, refreshOrders } =
    useAuth()

  const [manualId, setManualId] = useState(null)
  const [lookupDraft, setLookupDraft] = useState(null)
  const [refreshTick, setRefreshTick] = useState(0)
  const [fetchState, setFetchState] = useState({
    orderId: '',
    loading: false,
    data: null,
  })

  const defaultOrderId = paramOrderId || (!authLoading ? orders[0]?.id || '' : '')
  const activeOrderId = (manualId ?? defaultOrderId).trim()
  const lookupInput = lookupDraft ?? activeOrderId

  useEffect(() => {
    let active = true
    if (!activeOrderId) {
      return () => {
        active = false
      }
    }

    Promise.resolve()
      .then(() => {
        if (active) {
          setFetchState((prev) => ({
            orderId: activeOrderId,
            loading: true,
            data:
              prev.orderId.toLowerCase() === activeOrderId.toLowerCase() ? prev.data : null,
          }))
        }
        return trackOrder(activeOrderId)
      })
      .then((found) => {
        if (active) {
          setFetchState({ orderId: activeOrderId, loading: false, data: found || null })
        }
      })
      .catch(() => {
        if (active) {
          setFetchState({ orderId: activeOrderId, loading: false, data: null })
        }
      })

    return () => {
      active = false
    }
  }, [activeOrderId, refreshTick, trackOrder])

  const liveOrder =
    fetchState.orderId.toLowerCase() === activeOrderId.toLowerCase() ? fetchState.data : null
  const localOrder = activeOrderId ? getOrderById(activeOrderId) : null
  const order = liveOrder || localOrder

  const isLoading =
    (Boolean(activeOrderId) &&
      !order &&
      (fetchState.orderId.toLowerCase() !== activeOrderId.toLowerCase() ||
        fetchState.loading)) ||
    (!activeOrderId && authLoading)

  const currentStepIdx = order
    ? Math.max(0, ORDER_STATUS_STEPS.indexOf(order.status))
    : 0

  const selectOrderToTrack = (nextId) => {
    const cleaned = String(nextId || '').trim()
    if (!cleaned) return
    setLookupDraft(cleaned)
    setManualId(cleaned)
    setRefreshTick((t) => t + 1)
    if (isAuthenticated) refreshOrders()
    if ((paramOrderId || '').toLowerCase() !== cleaned.toLowerCase()) {
      navigate(`/track-order/${encodeURIComponent(cleaned)}`)
    }
  }

  const handleLookup = (e) => {
    e.preventDefault()
    selectOrderToTrack(lookupInput)
  }

  return (
    <div className="bg-[#F5F7FA] min-h-screen py-8 sm:py-10">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs items={[{ label: 'Track Order' }]} />

        <div className="mt-4 mb-8">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#101828]">
            Track Your Order
          </h1>
          <p className="mt-1 text-sm text-[#667085]">
            Enter your NEXORA Order ID to inspect live fulfillment milestones.
          </p>
        </div>

        {/* Search Form */}
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 sm:p-6 mb-6">
          <form onSubmit={handleLookup} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#667085]" />
              <input
                type="text"
                value={lookupInput}
                onChange={(e) => setLookupDraft(e.target.value)}
                placeholder="Enter Order ID (e.g. NX-12345)"
                className="w-full rounded-xl border border-[#E5E7EB] bg-[#F5F7FA] py-2.5 pl-10 pr-4 text-sm font-mono text-[#101828] outline-none focus:border-[#2563EB] focus:bg-white"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-[#2563EB] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors"
            >
              Track Order
            </button>
          </form>

          {orders.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
              <span className="text-[#667085]">Recent orders:</span>
              {orders.slice(0, 4).map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => selectOrderToTrack(o.id)}
                  className={`rounded-lg border px-2.5 py-1 font-mono font-semibold transition-colors ${
                    activeOrderId.toLowerCase() === o.id.toLowerCase()
                      ? 'border-[#2563EB] bg-blue-50 text-[#2563EB]'
                      : 'border-[#E5E7EB] bg-[#F5F7FA] text-[#101828] hover:border-[#2563EB]/40'
                  }`}
                >
                  {o.id}
                </button>
              ))}
            </div>
          )}
        </div>

        {isLoading ? (
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-12 text-center">
            <p className="text-sm font-medium text-[#667085]">
              Checking live order status...
            </p>
          </div>
        ) : order ? (
          <div className="space-y-6">
            {/* Timeline Card */}
            <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#E5E7EB]">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#667085]">
                    Order ID
                  </span>
                  <h2 className="font-mono text-xl font-extrabold text-[#101828]">
                    {order.id}
                  </h2>
                  <p className="text-xs text-[#667085] mt-0.5">
                    Ordered on {formatDate(order.date)}
                  </p>
                </div>

                <div
                  className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-bold ${
                    order.status === 'Cancelled'
                      ? 'bg-red-50 border-red-200 text-[#EF4444]'
                      : 'bg-blue-50 border-[#2563EB]/20 text-[#2563EB]'
                  }`}
                >
                  <Truck className="h-4 w-4" />
                  Status: {order.status}
                </div>
              </div>

              {/* 6-Stage Timeline */}
              {order.status !== 'Cancelled' && (
                <div className="mt-8 grid grid-cols-2 sm:grid-cols-6 gap-4">
                  {ORDER_STATUS_STEPS.map((step, idx) => {
                    const completed = idx <= currentStepIdx
                    const isCurrent = idx === currentStepIdx
                    return (
                      <div key={step} className="relative flex flex-col items-center text-center">
                        <div
                          className={`z-10 flex h-9 w-9 items-center justify-center rounded-full border-2 transition-all ${
                            completed
                              ? 'border-[#2563EB] bg-[#2563EB] text-white'
                              : 'border-[#E5E7EB] bg-white text-[#98A2B3]'
                          } ${isCurrent ? 'ring-4 ring-[#2563EB]/20' : ''}`}
                        >
                          {completed ? (
                            <Check className="h-4 w-4" />
                          ) : (
                            <span className="text-xs font-bold">{idx + 1}</span>
                          )}
                        </div>
                        <p
                          className={`mt-2.5 text-xs font-semibold leading-tight ${
                            completed ? 'text-[#101828]' : 'text-[#98A2B3]'
                          }`}
                        >
                          {step}
                        </p>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Product & Address Summary */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
              <div className="md:col-span-7 rounded-2xl border border-[#E5E7EB] bg-white p-6">
                <h3 className="text-sm font-bold uppercase tracking-wider text-[#101828] mb-4">
                  Product Summary
                </h3>
                <div className="divide-y divide-[#E5E7EB]">
                  {(order.items || []).map((item, i) => (
                    <div key={i} className="py-3 flex items-center gap-3">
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
                        </p>
                      </div>
                      <span className="text-sm font-bold text-[#101828]">
                        {formatCurrency((item.price || 0) * (item.quantity || 1))}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="mt-4 pt-4 border-t border-[#E5E7EB] flex justify-between text-sm font-extrabold text-[#101828]">
                  <span>Order Total</span>
                  <span>{formatCurrency(order.total)}</span>
                </div>
              </div>

              <div className="md:col-span-5 rounded-2xl border border-[#E5E7EB] bg-white p-6 space-y-4">
                <h3 className="text-sm font-bold uppercase tracking-wider text-[#101828]">
                  Delivery Address
                </h3>
                <div className="flex items-start gap-3">
                  <MapPin className="h-5 w-5 text-[#2563EB] shrink-0 mt-0.5" />
                  <div className="text-sm text-[#667085] leading-relaxed">
                    {order.address?.name && (
                      <p className="font-bold text-[#101828]">{order.address.name}</p>
                    )}
                    {order.address?.addressLine && <p>{order.address.addressLine}</p>}
                    <p>
                      {[order.address?.city, order.address?.state].filter(Boolean).join(', ')}
                      {order.address?.pinCode ? ` — ${order.address.pinCode}` : ''}
                    </p>
                    {order.phone && <p className="mt-1 text-xs">Phone: {order.phone}</p>}
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : activeOrderId ? (
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-12 text-center">
            <PackageCheck className="mx-auto h-10 w-10 text-[#667085] mb-3" />
            <h2 className="text-lg font-bold text-[#101828]">
              Order &ldquo;{activeOrderId}&rdquo; not found
            </h2>
            <p className="mt-1 text-sm text-[#667085]">
              Check the Order ID or select one of your recent orders above.
            </p>
          </div>
        ) : (
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-12 text-center">
            <PackageCheck className="mx-auto h-10 w-10 text-[#667085] mb-3" />
            <h2 className="text-lg font-bold text-[#101828]">
              Enter your Order ID to track
            </h2>
            <p className="mt-1 text-sm text-[#667085]">
              You can find your Order ID (e.g. NX-12345) in your confirmation or My Orders page.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

export default function OrderTracking() {
  const { orderId } = useParams()
  return <OrderTrackingContent key={orderId || 'default'} paramOrderId={orderId} />
}
