import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  User,
  Package,
  MapPin,
  Heart,
  Shield,
  LogOut,
  Plus,
  Trash2,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useWishlist } from '../context/WishlistContext'
import { useProducts } from '../context/ProductContext'
import { useCart } from '../context/CartContext'
import { useToast } from '../context/ToastContext'
import Breadcrumbs from '../components/common/Breadcrumbs'
import ProductImage from '../components/common/ProductImage'
import { formatCurrency, formatDate } from '../utils/formatters'

const TABS = [
  { id: 'overview', label: 'Account Overview', icon: LayoutDashboard },
  { id: 'profile', label: 'My Profile', icon: User },
  { id: 'orders', label: 'My Orders', icon: Package },
  { id: 'addresses', label: 'Addresses', icon: MapPin },
  { id: 'wishlist', label: 'Wishlist', icon: Heart },
  { id: 'security', label: 'Password & Security', icon: Shield },
]

export default function Account({ initialTab = 'overview' }) {
  const navigate = useNavigate()
  const {
    user,
    isAuthenticated,
    orders,
    addresses,
    logout,
    updateProfile,
    changePassword,
    cancelOrder,
    addAddress,
    deleteAddress,
    setDefaultAddress,
    refreshOrders,
  } = useAuth()
  const { wishlistIds, removeFromWishlist } = useWishlist()
  const { products } = useProducts()
  const { addToCart } = useCart()
  const { showToast } = useToast()

  const [activeTab, setActiveTab] = useState(initialTab)

  useEffect(() => {
    refreshOrders()
  }, [refreshOrders])

  // Profile edit state
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
  })

  // Address add state
  const [showAddrForm, setShowAddrForm] = useState(false)
  const [addrForm, setAddrForm] = useState({
    label: 'Home',
    name: user?.name || '',
    phone: user?.phone || '',
    addressLine: '',
    city: '',
    state: '',
    pinCode: '',
  })

  // Security password state
  const [pwdForm, setPwdForm] = useState({
    current: '',
    next: '',
    confirm: '',
  })

  if (!isAuthenticated) {
    return (
      <div className="bg-[#F5F7FA] min-h-[70vh] py-16 px-4 text-center">
        <div className="mx-auto max-w-md rounded-2xl border border-[#E5E7EB] bg-white p-8">
          <User className="mx-auto h-10 w-10 text-[#2563EB] mb-3" />
          <h1 className="text-xl font-bold text-[#101828]">Sign in to your account</h1>
          <p className="mt-1.5 text-sm text-[#667085]">
            Access your orders, saved addresses, and NEXORA profile settings.
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <Link
              to="/login"
              className="rounded-xl bg-[#2563EB] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="rounded-xl border border-[#E5E7EB] bg-white px-5 py-2.5 text-sm font-semibold text-[#101828]"
            >
              Register
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const wishlistProducts = wishlistIds
    .map((id) => products.find((p) => p.id === id))
    .filter(Boolean)

  const handleSaveProfile = (e) => {
    e.preventDefault()
    if (!profileForm.name.trim() || !profileForm.email.trim()) return
    updateProfile(profileForm)
  }

  const handleAddAddress = (e) => {
    e.preventDefault()
    if (!addrForm.addressLine.trim() || !addrForm.city.trim() || !addrForm.pinCode.trim()) {
      showToast('Please fill all required address fields', 'error')
      return
    }
    addAddress(addrForm)
    setAddrForm({
      label: 'Office',
      name: user.name,
      phone: user.phone,
      addressLine: '',
      city: '',
      state: '',
      pinCode: '',
    })
    setShowAddrForm(false)
  }

  const handleUpdatePassword = async (e) => {
    e.preventDefault()
    if (!pwdForm.current || pwdForm.next.length < 6) {
      showToast('New password must be at least 6 characters', 'error')
      return
    }
    if (pwdForm.next !== pwdForm.confirm) {
      showToast('Passwords do not match', 'error')
      return
    }
    try {
      await changePassword({
        currentPassword: pwdForm.current,
        newPassword: pwdForm.next,
      })
      setPwdForm({ current: '', next: '', confirm: '' })
    } catch {
      // Toast handled by AuthContext
    }
  }

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="bg-[#F5F7FA] min-h-screen py-8 sm:py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs items={[{ label: 'My Account' }]} />

        <div className="mt-4 mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#101828]">
              Welcome, {user.name}
            </h1>
            <p className="mt-1 text-sm text-[#667085]">
              {user.email} · <span className="text-[#2563EB] font-semibold">{user.tier}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 self-start rounded-xl border border-[#E5E7EB] bg-white px-4 py-2 text-xs font-semibold text-[#EF4444] hover:bg-red-50 transition-colors"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Sidebar Navigation */}
          <aside className="lg:col-span-3 rounded-2xl border border-[#E5E7EB] bg-white p-3 space-y-1">
            {TABS.map(({ id, label, icon: Icon }) => {
              const active = activeTab === id
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    active
                      ? 'bg-[#2563EB] text-white font-semibold'
                      : 'text-[#101828] hover:bg-[#F5F7FA]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{label}</span>
                </button>
              )
            })}
            <div className="pt-2 mt-2 border-t border-[#E5E7EB]">
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#EF4444] hover:bg-red-50 transition-colors"
              >
                <LogOut className="h-4 w-4 shrink-0" />
                <span>Logout</span>
              </button>
            </div>
          </aside>

          {/* Main Section Panel */}
          <div className="lg:col-span-9 space-y-6">
            {activeTab === 'overview' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#667085]">
                      Total Orders
                    </p>
                    <p className="mt-2 text-3xl font-extrabold text-[#101828]">
                      {orders.length}
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveTab('orders')}
                      className="mt-2 text-xs font-semibold text-[#2563EB] hover:underline"
                    >
                      View order history →
                    </button>
                  </div>
                  <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#667085]">
                      Saved Addresses
                    </p>
                    <p className="mt-2 text-3xl font-extrabold text-[#101828]">
                      {addresses.length}
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveTab('addresses')}
                      className="mt-2 text-xs font-semibold text-[#2563EB] hover:underline"
                    >
                      Manage addresses →
                    </button>
                  </div>
                  <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#667085]">
                      Wishlist Items
                    </p>
                    <p className="mt-2 text-3xl font-extrabold text-[#101828]">
                      {wishlistProducts.length}
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveTab('wishlist')}
                      className="mt-2 text-xs font-semibold text-[#2563EB] hover:underline"
                    >
                      View saved gear →
                    </button>
                  </div>
                </div>

                {/* Recent Order Preview */}
                {orders[0] && (
                  <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                      <h2 className="text-base font-bold text-[#101828]">
                        Latest Order
                      </h2>
                      <Link
                        to={`/track-order/${orders[0].id}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline"
                      >
                        Track {orders[0].id}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-[#F5F7FA] p-4">
                      <div>
                        <p className="text-sm font-bold text-[#101828]">
                          Order {orders[0].id}
                        </p>
                        <p className="text-xs text-[#667085] mt-0.5">
                          Placed on {formatDate(orders[0].date)} · {orders[0].items.length} item(s)
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-[#2563EB]">
                          {orders[0].status}
                        </span>
                        <span className="text-sm font-extrabold text-[#101828]">
                          {formatCurrency(orders[0].total)}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'profile' && (
              <form
                onSubmit={handleSaveProfile}
                className="rounded-2xl border border-[#E5E7EB] bg-white p-6 space-y-5"
              >
                <h2 className="text-lg font-bold text-[#101828]">My Profile</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#101828] mb-1">
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={profileForm.name}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, name: e.target.value })
                      }
                      className="w-full rounded-xl border border-[#E5E7EB] bg-[#F5F7FA] px-3.5 py-2.5 text-sm outline-none focus:border-[#2563EB] focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#101828] mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={profileForm.email}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, email: e.target.value })
                      }
                      className="w-full rounded-xl border border-[#E5E7EB] bg-[#F5F7FA] px-3.5 py-2.5 text-sm outline-none focus:border-[#2563EB] focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#101828] mb-1">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      value={profileForm.phone}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, phone: e.target.value })
                      }
                      className="w-full rounded-xl border border-[#E5E7EB] bg-[#F5F7FA] px-3.5 py-2.5 text-sm outline-none focus:border-[#2563EB] focus:bg-white"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="rounded-xl bg-[#2563EB] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
                >
                  Save Changes
                </button>
              </form>
            )}

            {activeTab === 'orders' && (
              <div className="space-y-4">
                {orders.map((order) => (
                  <div
                    key={order.id}
                    className="rounded-2xl border border-[#E5E7EB] bg-white p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E5E7EB]">
                      <div>
                        <span className="font-mono text-sm font-bold text-[#101828]">
                          {order.id}
                        </span>
                        <span className="mx-2 text-[#D0D5DD]">•</span>
                        <span className="text-xs text-[#667085]">
                          {formatDate(order.date)}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            order.status === 'Delivered'
                              ? 'bg-green-50 text-[#16A34A]'
                              : order.status === 'Cancelled'
                                ? 'bg-red-50 text-[#EF4444]'
                                : 'bg-blue-50 text-[#2563EB]'
                          }`}
                        >
                          {order.status}
                        </span>
                        {['Order Placed', 'Confirmed', 'Processing'].includes(order.status) && (
                          <button
                            type="button"
                            onClick={() => cancelOrder(order.id)}
                            className="text-xs font-semibold text-[#EF4444] hover:underline"
                          >
                            Cancel
                          </button>
                        )}
                        <Link
                          to={`/track-order/${order.id}`}
                          className="text-xs font-semibold text-[#2563EB] hover:underline"
                        >
                          Track Order →
                        </Link>
                      </div>
                    </div>

                    <div className="space-y-3">
                      {order.items.map((item, idx) => (
                        <div key={idx} className="flex items-center gap-3">
                          <ProductImage
                            src={item.image}
                            alt={item.name}
                            className="h-12 w-12 rounded-lg p-1 shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-[#101828] truncate">
                              {item.name}
                            </p>
                            <p className="text-xs text-[#667085]">
                              Qty: {item.quantity} · {item.color}
                            </p>
                          </div>
                          <span className="text-sm font-bold text-[#101828]">
                            {formatCurrency(item.price * item.quantity)}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="pt-3 border-t border-[#E5E7EB] flex flex-wrap items-center justify-between gap-2 text-sm">
                      <span className="text-[#667085]">
                        Payment: <strong className="text-[#101828]">{order.paymentMethod}</strong>{' '}
                        <span
                          className={`ml-1 inline-flex rounded-full px-2 py-0.5 text-[11px] font-bold ${
                            order.paymentStatus === 'Paid'
                              ? 'bg-green-50 text-[#16A34A]'
                              : order.paymentStatus === 'Failed'
                                ? 'bg-red-50 text-[#EF4444]'
                                : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {order.paymentStatus || 'Pending'}
                        </span>
                        {order.razorpayPaymentId && (
                          <span className="ml-2 font-mono text-xs text-[#667085]">
                            ({order.razorpayPaymentId})
                          </span>
                        )}
                      </span>
                      <span className="text-base font-extrabold text-[#101828]">
                        Total: {formatCurrency(order.total)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'addresses' && (
              <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-[#101828]">Saved Addresses</h2>
                  <button
                    type="button"
                    onClick={() => setShowAddrForm(!showAddrForm)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                  >
                    <Plus className="h-4 w-4" />
                    Add Address
                  </button>
                </div>

                {showAddrForm && (
                  <form
                    onSubmit={handleAddAddress}
                    className="rounded-xl border border-[#E5E7EB] bg-[#F5F7FA] p-4 grid grid-cols-1 sm:grid-cols-2 gap-3"
                  >
                    <input
                      type="text"
                      placeholder="Label (Home / Office)"
                      value={addrForm.label}
                      onChange={(e) =>
                        setAddrForm({ ...addrForm, label: e.target.value })
                      }
                      className="rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-sm"
                    />
                    <input
                      type="text"
                      placeholder="Receiver Name"
                      value={addrForm.name}
                      onChange={(e) =>
                        setAddrForm({ ...addrForm, name: e.target.value })
                      }
                      className="rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-sm"
                    />
                    <input
                      type="text"
                      placeholder="Street Address *"
                      value={addrForm.addressLine}
                      onChange={(e) =>
                        setAddrForm({ ...addrForm, addressLine: e.target.value })
                      }
                      className="sm:col-span-2 rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-sm"
                    />
                    <input
                      type="text"
                      placeholder="City *"
                      value={addrForm.city}
                      onChange={(e) =>
                        setAddrForm({ ...addrForm, city: e.target.value })
                      }
                      className="rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-sm"
                    />
                    <input
                      type="text"
                      placeholder="State"
                      value={addrForm.state}
                      onChange={(e) =>
                        setAddrForm({ ...addrForm, state: e.target.value })
                      }
                      className="rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-sm"
                    />
                    <input
                      type="text"
                      placeholder="PIN Code *"
                      maxLength={6}
                      value={addrForm.pinCode}
                      onChange={(e) =>
                        setAddrForm({ ...addrForm, pinCode: e.target.value })
                      }
                      className="rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-sm"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="submit"
                        className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white"
                      >
                        Save Address
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowAddrForm(false)}
                        className="rounded-lg px-3 py-2 text-xs font-semibold text-[#667085]"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {addresses.map((addr) => (
                    <div
                      key={addr.id}
                      className={`rounded-xl border p-4 ${
                        addr.isDefault
                          ? 'border-[#2563EB] bg-blue-50/30'
                          : 'border-[#E5E7EB] bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#101828]">
                          {addr.label}
                          {addr.isDefault && (
                            <span className="inline-flex items-center gap-1 rounded bg-[#2563EB] px-1.5 py-0.5 text-[10px] text-white">
                              <CheckCircle2 className="h-3 w-3" /> Default
                            </span>
                          )}
                        </span>
                        <button
                          type="button"
                          onClick={() => deleteAddress(addr.id)}
                          aria-label="Delete address"
                          className="text-[#667085] hover:text-[#EF4444]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <p className="text-sm font-semibold text-[#101828]">{addr.name}</p>
                      <p className="text-xs text-[#667085] mt-1 leading-relaxed">
                        {addr.addressLine}, {addr.city}, {addr.state} — {addr.pinCode}
                      </p>
                      {!addr.isDefault && (
                        <button
                          type="button"
                          onClick={() => setDefaultAddress(addr.id)}
                          className="mt-3 text-xs font-semibold text-[#2563EB] hover:underline"
                        >
                          Set as Default
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'wishlist' && (
              <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
                <div className="flex items-center justify-between mb-5">
                  <h2 className="text-lg font-bold text-[#101828]">
                    Saved Wishlist ({wishlistProducts.length})
                  </h2>
                  <Link
                    to="/wishlist"
                    className="text-xs font-semibold text-[#2563EB] hover:underline"
                  >
                    Open Full Wishlist →
                  </Link>
                </div>
                {wishlistProducts.length === 0 ? (
                  <p className="text-sm text-[#667085]">No items in your wishlist yet.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {wishlistProducts.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center gap-3 rounded-xl border border-[#E5E7EB] p-3"
                      >
                        <ProductImage
                          src={p.images?.[0]}
                          alt={p.name}
                          category={p.category}
                          className="h-16 w-16 rounded-lg p-1.5 shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <Link
                            to={`/product/${p.id}`}
                            className="text-sm font-bold text-[#101828] truncate block hover:text-[#2563EB]"
                          >
                            {p.name}
                          </Link>
                          <p className="text-xs font-bold text-[#101828] mt-0.5">
                            {formatCurrency(p.price)}
                          </p>
                          <div className="mt-2 flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => {
                                addToCart(p)
                                removeFromWishlist(p.id)
                              }}
                              className="text-xs font-semibold text-[#2563EB] hover:underline"
                            >
                              Move to Cart
                            </button>
                            <button
                              type="button"
                              onClick={() => removeFromWishlist(p.id)}
                              className="text-xs text-[#667085] hover:text-[#EF4444]"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'security' && (
              <form
                onSubmit={handleUpdatePassword}
                className="rounded-2xl border border-[#E5E7EB] bg-white p-6 space-y-4 max-w-xl"
              >
                <h2 className="text-lg font-bold text-[#101828]">
                  Password & Security
                </h2>
                <div>
                  <label className="block text-xs font-semibold text-[#101828] mb-1">
                    Current Password
                  </label>
                  <input
                    type="password"
                    value={pwdForm.current}
                    onChange={(e) =>
                      setPwdForm({ ...pwdForm, current: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#E5E7EB] bg-[#F5F7FA] px-3.5 py-2.5 text-sm outline-none focus:border-[#2563EB] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#101828] mb-1">
                    New Password
                  </label>
                  <input
                    type="password"
                    value={pwdForm.next}
                    onChange={(e) => setPwdForm({ ...pwdForm, next: e.target.value })}
                    className="w-full rounded-xl border border-[#E5E7EB] bg-[#F5F7FA] px-3.5 py-2.5 text-sm outline-none focus:border-[#2563EB] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#101828] mb-1">
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    value={pwdForm.confirm}
                    onChange={(e) =>
                      setPwdForm({ ...pwdForm, confirm: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#E5E7EB] bg-[#F5F7FA] px-3.5 py-2.5 text-sm outline-none focus:border-[#2563EB] focus:bg-white"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-xl bg-[#2563EB] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
                >
                  Update Password
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
