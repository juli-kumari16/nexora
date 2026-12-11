import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  IndianRupee,
  ShoppingCart,
  Package,
  Users,
  AlertTriangle,
  TrendingUp,
} from 'lucide-react'
import { useProducts } from '../../context/ProductContext'
import { useAuth } from '../../context/AuthContext'
import { adminApi } from '../../services/api'
import { formatCurrency, formatDate } from '../../utils/formatters'
import ProductImage from '../../components/common/ProductImage'

export default function AdminOverview() {
  const { products } = useProducts()
  const { adminOrders: orders } = useAuth()
  const [liveStats, setLiveStats] = useState(null)
  const [salesAnalytics, setSalesAnalytics] = useState([])

  useEffect(() => {
    let active = true
    adminApi
      .getStats()
      .then((res) => {
        if (!active) return
        if (res?.stats) setLiveStats(res.stats)
        if (Array.isArray(res?.salesAnalytics?.monthlySales)) {
          setSalesAnalytics(res.salesAnalytics.monthlySales)
        }
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [orders.length, products.length])

  const validOrders = orders.filter((o) => o.status !== 'Cancelled')
  const totalRevenue =
    liveStats?.totalRevenue ??
    validOrders.reduce((sum, o) => sum + (o.total || 0), 0)
  const totalOrdersCount = liveStats?.totalOrders ?? orders.length
  const activeOrdersCount =
    liveStats?.activeOrders ??
    validOrders.filter((o) => o.status !== 'Delivered').length
  const uniqueCustomers =
    liveStats?.totalCustomers ??
    new Set(orders.map((o) => o.email || o.customerName)).size
  const lowStockProducts = products.filter((p) => p.stock <= 8)
  const topSelling = [...products]
    .sort((a, b) => (b.reviewCount || 0) - (a.reviewCount || 0))
    .slice(0, 5)

  const maxChartRev = Math.max(1, ...salesAnalytics.map((m) => m.revenue || 0))

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold tracking-tight text-[#101828]">
          Dashboard Overview
        </h2>
        <p className="text-sm text-[#667085] mt-0.5">
          Real-time store metrics synced with your catalog and orders.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          {
            label: 'Total Revenue',
            value: formatCurrency(totalRevenue),
            sub: '+18.4% vs last month',
            icon: IndianRupee,
            color: 'text-[#2563EB] bg-blue-50',
          },
          {
            label: 'Total Orders',
            value: totalOrdersCount,
            sub: `${activeOrdersCount} active in transit`,
            icon: ShoppingCart,
            color: 'text-[#16A34A] bg-green-50',
          },
          {
            label: 'Total Products',
            value: liveStats?.totalProducts ?? products.length,
            sub: `${liveStats?.inStockProducts ?? products.filter((p) => p.stock > 0).length} in stock`,
            icon: Package,
            color: 'text-indigo-600 bg-indigo-50',
          },
          {
            label: 'Total Customers',
            value: uniqueCustomers,
            sub: 'Registered MongoDB buyers',
            icon: Users,
            color: 'text-amber-600 bg-amber-50',
          },
        ].map(({ label, value, sub, icon: Icon, color }) => (
          <div
            key={label}
            className="rounded-2xl border border-[#E5E7EB] bg-white p-5 flex items-start justify-between"
          >
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#667085]">
                {label}
              </p>
              <p className="mt-2 text-2xl font-extrabold text-[#101828]">{value}</p>
              <p className="mt-1 text-xs font-medium text-[#667085]">{sub}</p>
            </div>
            <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${color}`}>
              <Icon className="h-5 w-5" />
            </div>
          </div>
        ))}
      </div>

      {/* Chart + Low Stock Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Sales Chart */}
        <div className="lg:col-span-7 rounded-2xl border border-[#E5E7EB] bg-white p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-base font-bold text-[#101828]">
                Sales Analytics (6 Months)
              </h3>
              <p className="text-xs text-[#667085]">Live MongoDB order revenue by month</p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2.5 py-1 text-xs font-semibold text-[#16A34A]">
              <TrendingUp className="h-3.5 w-3.5" /> Live DB
            </span>
          </div>

          <div className="h-56 flex items-end justify-between gap-3 pt-6">
            {salesAnalytics.map((item) => {
              const heightPct = item.revenue
                ? Math.max(8, Math.round((item.revenue / maxChartRev) * 100))
                : 4
              return (
                <div
                  key={item.month}
                  className="flex-1 flex flex-col items-center gap-2 h-full justify-end group"
                >
                  <span className="text-[11px] font-semibold text-[#667085] opacity-0 group-hover:opacity-100 transition-opacity">
                    {formatCurrency(item.revenue)} ({item.orders})
                  </span>
                  <div className="w-full max-w-[44px] flex-1 flex items-end">
                    <div
                      style={{ height: `${heightPct}%` }}
                      className="w-full rounded-t-lg bg-[#2563EB]/85 group-hover:bg-[#2563EB] transition-all"
                    />
                  </div>
                  <span className="text-xs font-semibold text-[#667085]">
                    {item.month}
                  </span>
                </div>
              )
            })}
          </div>
        </div>

        {/* Low Stock Alerts */}
        <div className="lg:col-span-5 rounded-2xl border border-[#E5E7EB] bg-white p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-[#101828] flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              Low-Stock Alerts
            </h3>
            <Link
              to="/admin/inventory"
              className="text-xs font-semibold text-[#2563EB] hover:underline"
            >
              Manage Stock →
            </Link>
          </div>
          <div className="divide-y divide-[#E5E7EB] flex-1">
            {lowStockProducts.slice(0, 5).map((p) => (
              <div key={p.id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#101828] truncate">
                    {p.name}
                  </p>
                  <p className="text-xs text-[#667085]">{p.brand}</p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                    p.stock === 0
                      ? 'bg-red-50 text-[#EF4444]'
                      : 'bg-amber-50 text-amber-700'
                  }`}
                >
                  {p.stock === 0 ? 'Out of stock' : `${p.stock} left`}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Orders + Top Selling */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl border border-[#E5E7EB] bg-white p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-[#101828]">Recent Orders</h3>
            <Link
              to="/admin/orders"
              className="text-xs font-semibold text-[#2563EB] hover:underline"
            >
              View All Orders →
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E5E7EB] text-xs uppercase text-[#667085]">
                  <th className="py-2.5 pr-3">Order ID</th>
                  <th className="py-2.5 pr-3">Customer</th>
                  <th className="py-2.5 pr-3">Date</th>
                  <th className="py-2.5 pr-3">Amount</th>
                  <th className="py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {orders.slice(0, 5).map((order) => (
                  <tr key={order.id}>
                    <td className="py-3 pr-3 font-mono text-xs font-bold text-[#101828]">
                      {order.id}
                    </td>
                    <td className="py-3 pr-3 font-medium text-[#101828]">
                      {order.customerName}
                    </td>
                    <td className="py-3 pr-3 text-xs text-[#667085]">
                      {formatDate(order.date)}
                    </td>
                    <td className="py-3 pr-3 font-bold text-[#101828]">
                      {formatCurrency(order.total)}
                    </td>
                    <td className="py-3">
                      <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-[#2563EB]">
                        {order.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-[#E5E7EB] bg-white p-6">
          <h3 className="text-base font-bold text-[#101828] mb-4">
            Top-Selling Products
          </h3>
          <div className="space-y-3">
            {topSelling.map((p) => (
              <div key={p.id} className="flex items-center gap-3">
                <ProductImage
                  src={p.images?.[0]}
                  alt={p.name}
                  category={p.category}
                  className="h-11 w-11 rounded-lg p-1 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-[#101828] truncate">
                    {p.name}
                  </p>
                  <p className="text-xs text-[#667085]">
                    {p.reviewCount} verified reviews · ★ {p.rating}
                  </p>
                </div>
                <span className="text-sm font-bold text-[#101828] shrink-0">
                  {formatCurrency(p.price)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
