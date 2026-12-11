import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  CreditCard,
  Smartphone,
  Banknote,
  ShieldCheck,
  Lock,
  ArrowRight,
  ShoppingBag,
  MapPin,
  Plus,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
} from 'lucide-react'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import { useProducts } from '../context/ProductContext'
import { useToast } from '../context/ToastContext'
import { paymentApi } from '../services/api'
import { loadRazorpayScript } from '../utils/razorpay'
import Breadcrumbs from '../components/common/Breadcrumbs'
import ProductImage from '../components/common/ProductImage'
import { formatCurrency } from '../utils/formatters'

export default function Checkout() {
  const navigate = useNavigate()
  const { items, subtotal, couponDiscount, shippingFee, total, clearCart, appliedCoupon } = useCart()
  const { user, addresses, placeOrder, addAddress, recordVerifiedOrder, isAuthenticated } = useAuth()
  const { refreshCatalog } = useProducts()
  const { showToast } = useToast()

  const [selectedAddressId, setSelectedAddressId] = useState(null)
  const [addingNewAddress, setAddingNewAddress] = useState(false)
  const [savingAddress, setSavingAddress] = useState(false)

  const activeAddress =
    addresses.find((a) => (a.id || a._id) === selectedAddressId) ||
    addresses.find((a) => a.isDefault) ||
    addresses[0] ||
    null
  const showAddressForm = addresses.length === 0 || addingNewAddress

  const [form, setForm] = useState({
    label: 'Home',
    customerName: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    addressLine: '',
    city: '',
    state: '',
    pinCode: '',
    paymentMethod: 'UPI',
    upiId: '',
  })

  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [verifyingPayment, setVerifyingPayment] = useState(false)
  const [paymentError, setPaymentError] = useState('')
  const [pendingRetryOrder, setPendingRetryOrder] = useState(null)

  if (items.length === 0) {
    return (
      <div className="bg-[#F5F7FA] min-h-[70vh] py-16 px-4 text-center">
        <div className="mx-auto max-w-md rounded-2xl border border-[#E5E7EB] bg-white p-8">
          <ShoppingBag className="mx-auto h-10 w-10 text-[#2563EB] mb-3" />
          <h1 className="text-xl font-bold text-[#101828]">Your cart is empty</h1>
          <p className="mt-1.5 text-sm text-[#667085]">
            Add electronics to your cart before proceeding to checkout.
          </p>
          <Link
            to="/shop"
            className="mt-5 inline-flex rounded-xl bg-[#2563EB] px-6 py-2.5 text-sm font-semibold text-white"
          >
            Return to Shop
          </Link>
        </div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return (
      <div className="bg-[#F5F7FA] min-h-[70vh] py-16 px-4 text-center">
        <div className="mx-auto max-w-md rounded-2xl border border-[#E5E7EB] bg-white p-8">
          <Lock className="mx-auto h-10 w-10 text-[#2563EB] mb-3" />
          <h1 className="text-xl font-bold text-[#101828]">Sign in to Checkout</h1>
          <p className="mt-1.5 text-sm text-[#667085]">
            Please sign in or create an account so your order is securely saved to your profile.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link
              to="/login"
              className="inline-flex rounded-xl bg-[#2563EB] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="inline-flex rounded-xl border border-[#E5E7EB] bg-[#F5F7FA] px-6 py-2.5 text-sm font-semibold text-[#101828] hover:border-[#2563EB]"
            >
              Create Account
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const openNewAddressForm = () => {
    setForm((prev) => ({
      ...prev,
      label: addresses.length === 0 ? 'Home' : 'Office',
      customerName: user?.name || '',
      email: user?.email || prev.email || '',
      phone: user?.phone || '',
      addressLine: '',
      city: '',
      state: '',
      pinCode: '',
    }))
    setErrors({})
    setAddingNewAddress(true)
  }

  const validateAddressFields = () => {
    const nextErrors = {}
    const emailToCheck = (form.email || user?.email || '').trim()
    if (!form.customerName.trim()) nextErrors.customerName = 'Full name is required'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailToCheck)) {
      nextErrors.email = 'Valid email address is required'
    }
    if (!/^[+\d\s()-]{10,15}$/.test(form.phone.trim())) {
      nextErrors.phone = 'Enter a valid 10-digit phone number'
    }
    if (!form.addressLine.trim() || form.addressLine.trim().length < 6) {
      nextErrors.addressLine = 'Complete street address is required'
    }
    if (!form.city.trim()) nextErrors.city = 'City is required'
    if (!form.state.trim()) nextErrors.state = 'State is required'
    if (!/^\d{6}$/.test(form.pinCode.trim())) {
      nextErrors.pinCode = 'Enter a valid 6-digit PIN code'
    }
    return nextErrors
  }

  const handleSaveNewAddress = async () => {
    const addrErrors = validateAddressFields()
    if (Object.keys(addrErrors).length > 0) {
      setErrors(addrErrors)
      return
    }
    setErrors({})
    setSavingAddress(true)
    try {
      const saved = await addAddress({
        label: form.label.trim() || 'Home',
        name: form.customerName.trim(),
        phone: form.phone.trim(),
        addressLine: form.addressLine.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        pinCode: form.pinCode.trim(),
        isDefault: addresses.length === 0,
      })
      if (saved?.id || saved?._id) {
        setSelectedAddressId(saved.id || saved._id)
      }
      setAddingNewAddress(false)
    } catch {
      // Toast handled by AuthContext
    } finally {
      setSavingAddress(false)
    }
  }

  const validate = () => {
    const nextErrors = showAddressForm ? validateAddressFields() : {}
    if (!showAddressForm && !activeAddress) {
      nextErrors.addressLine = 'Please select or add a delivery address'
    }
    if (
      form.paymentMethod === 'UPI' &&
      !/^[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9.-]{2,}$/.test(form.upiId.trim())
    ) {
      nextErrors.upiId = 'Enter a valid UPI ID (e.g. name@okaxis)'
    }

    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const buildOrderPayload = () => {
    const shippingSource = showAddressForm
      ? {
          label: form.label.trim() || 'Home',
          name: form.customerName.trim(),
          phone: form.phone.trim(),
          addressLine: form.addressLine.trim(),
          city: form.city.trim(),
          state: form.state.trim(),
          pinCode: form.pinCode.trim(),
        }
      : activeAddress

    const orderEmail = (form.email || user?.email || '').trim()
    return {
      shippingSource,
      orderEmail,
      payload: {
        customerName: shippingSource.name,
        email: orderEmail,
        phone: shippingSource.phone,
        address: {
          label: shippingSource.label || 'Home',
          name: shippingSource.name,
          phone: shippingSource.phone,
          addressLine: shippingSource.addressLine,
          city: shippingSource.city,
          state: shippingSource.state,
          pinCode: shippingSource.pinCode,
        },
        paymentMethod: form.paymentMethod,
        ...(form.paymentMethod === 'UPI' ? { upiId: form.upiId.trim() } : {}),
        couponCode: appliedCoupon || undefined,
        retryOrderId: pendingRetryOrder?.orderId || undefined,
        items: items.map((item) => ({
          productId: item.productId || item.product?.id,
          color: item.color,
          variant: item.variant,
          quantity: item.quantity,
        })),
      },
    }
  }

  const launchRazorpayCheckout = async () => {
    if (!validate()) return
    setPaymentError('')
    setSubmitting(true)

    try {
      const sdkLoaded = await loadRazorpayScript()
      if (!sdkLoaded || typeof window.Razorpay !== 'function') {
        throw new Error(
          'Unable to load Razorpay Checkout right now. Please check your internet connection and retry.'
        )
      }

      const { shippingSource, orderEmail, payload } = buildOrderPayload()
      const created = await paymentApi.createOrder(payload)

      if (!created?.razorpayOrderId || !created?.keyId) {
        throw new Error('Server did not return valid Razorpay order details.')
      }

      setPendingRetryOrder({
        orderId: created.orderId,
        razorpayOrderId: created.razorpayOrderId,
      })

      let paymentHandled = false

      const rzp = new window.Razorpay({
        key: created.keyId,
        amount: created.amount,
        currency: created.currency || 'INR',
        name: 'NEXORA',
        description: `Order ${created.orderId}`,
        order_id: created.razorpayOrderId,
        prefill: {
          name: shippingSource.name || user?.name || '',
          email: orderEmail || '',
          contact: shippingSource.phone || user?.phone || '',
        },
        notes: {
          nexoraOrderId: created.orderId,
        },
        theme: {
          color: '#2563EB',
        },
        handler: async (response) => {
          paymentHandled = true
          setVerifyingPayment(true)
          try {
            const verified = await paymentApi.verify({
              orderId: created.orderId,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            })

            const finalOrder = await recordVerifiedOrder(verified.order)
            await clearCart()
            refreshCatalog()
            setPendingRetryOrder(null)
            showToast(`Payment successful! Order ${finalOrder.id} confirmed.`, 'success')
            navigate(`/order-success/${finalOrder.id}`)
          } catch (verifyErr) {
            const msg =
              verifyErr.message ||
              'Payment verification failed. If amount was debited, contact support or retry.'
            setPaymentError(msg)
            showToast(msg, 'error')
          } finally {
            setVerifyingPayment(false)
            setSubmitting(false)
          }
        },
        modal: {
          ondismiss: async () => {
            if (paymentHandled) return
            const msg =
              'Payment checkout was closed before completion. Your cart has been preserved so you can retry.'
            setPaymentError(msg)
            setSubmitting(false)
            try {
              await paymentApi.fail({
                orderId: created.orderId,
                razorpay_order_id: created.razorpayOrderId,
                reason: 'Customer closed Razorpay Checkout modal',
              })
            } catch {
              // Non-blocking failure log
            }
          },
        },
      })

      rzp.on('payment.failed', async (failResp) => {
        paymentHandled = true
        const errDesc =
          failResp?.error?.description ||
          failResp?.error?.reason ||
          'Payment failed at Razorpay. Please retry with another method.'
        setPaymentError(errDesc)
        showToast(errDesc, 'error')
        setSubmitting(false)
        try {
          await paymentApi.fail({
            orderId: created.orderId,
            razorpay_order_id: created.razorpayOrderId,
            reason: errDesc,
          })
        } catch {
          // Non-blocking failure log
        }
      })

      rzp.open()
    } catch (err) {
      const msg = err.message || 'Unable to start Razorpay Checkout. Please try again.'
      setPaymentError(msg)
      showToast(msg, 'error')
      setSubmitting(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validate()) return

    if (form.paymentMethod === 'Razorpay') {
      await launchRazorpayCheckout()
      return
    }

    setPaymentError('')
    setSubmitting(true)
    const { payload } = buildOrderPayload()

    try {
      const order = await placeOrder({
        ...payload,
        items,
        subtotal,
        discount: couponDiscount,
        shipping: shippingFee,
        total,
      })
      await clearCart()
      refreshCatalog()
      setPendingRetryOrder(null)
      navigate(`/order-success/${order.id}`)
    } catch (err) {
      showToast(err.message || 'Unable to place order. Please try again.', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const fieldClass = (name) =>
    `w-full rounded-xl border bg-[#F5F7FA] px-3.5 py-2.5 text-sm text-[#101828] outline-none transition-all focus:bg-white focus:ring-2 ${
      errors[name]
        ? 'border-[#EF4444] focus:border-[#EF4444] focus:ring-[#EF4444]/15'
        : 'border-[#E5E7EB] focus:border-[#2563EB] focus:ring-[#2563EB]/15'
    }`

  return (
    <div className="bg-[#F5F7FA] min-h-screen py-8 sm:py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs
          items={[{ label: 'Cart', to: '/cart' }, { label: 'Checkout' }]}
        />

        <div className="mt-4 mb-8">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#101828]">
            Secure Checkout
          </h1>
          <p className="mt-1 text-sm text-[#667085]">
            Simulated frontend checkout — no real payment is processed.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
        >
          {/* Left: Shipping & Payment */}
          <div className="lg:col-span-7 space-y-6">
            {/* 1. Delivery Address (Flipkart-style saved selector or first-time/new form) */}
            <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-[#101828] flex items-center gap-2">
                  <MapPin className="h-5 w-5 text-[#2563EB]" />
                  1. Delivery Address
                </h2>

                {addresses.length > 0 && !addingNewAddress && (
                  <button
                    type="button"
                    onClick={openNewAddressForm}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#2563EB]/30 bg-blue-50/60 px-3.5 py-2 text-xs font-semibold text-[#2563EB] hover:bg-blue-50 transition-colors"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add a New Address
                  </button>
                )}

                {addresses.length > 0 && addingNewAddress && (
                  <button
                    type="button"
                    onClick={() => {
                      setAddingNewAddress(false)
                      setErrors({})
                    }}
                    className="text-xs font-semibold text-[#667085] hover:text-[#101828]"
                  >
                    ← Back to Saved Addresses
                  </button>
                )}
              </div>

              {/* Saved Address Cards (Shown when user already has saved addresses) */}
              {!showAddressForm && (
                <div className="space-y-3">
                  {addresses.map((addr) => {
                    const addrId = addr.id || addr._id
                    const isSelected = (activeAddress?.id || activeAddress?._id) === addrId
                    return (
                      <label
                        key={addrId}
                        className={`flex items-start gap-3.5 rounded-xl border p-4 cursor-pointer transition-all ${
                          isSelected
                            ? 'border-[#2563EB] bg-blue-50/40 ring-1 ring-[#2563EB]'
                            : 'border-[#E5E7EB] bg-white hover:bg-[#F5F7FA]/60'
                        }`}
                      >
                        <input
                          type="radio"
                          name="deliveryAddress"
                          checked={isSelected}
                          onChange={() => setSelectedAddressId(addrId)}
                          className="mt-1 h-4 w-4 accent-[#2563EB] shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-[#101828]">
                              {addr.name}
                            </span>
                            <span className="rounded-md bg-[#F5F7FA] border border-[#E5E7EB] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#667085]">
                              {addr.label || 'Home'}
                            </span>
                            {addr.isDefault && (
                              <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-[#2563EB]">
                                <CheckCircle2 className="h-3 w-3" /> Default
                              </span>
                            )}
                            <span className="text-xs font-semibold text-[#101828] ml-auto">
                              {addr.phone}
                            </span>
                          </div>
                          <p className="mt-1.5 text-xs text-[#667085] leading-relaxed">
                            {addr.addressLine}, {addr.city}, {addr.state} —{' '}
                            <strong className="text-[#101828]">{addr.pinCode}</strong>
                          </p>
                        </div>
                      </label>
                    )
                  })}
                </div>
              )}

              {/* Address Form (First-time customer OR when "+ Add a New Address" is clicked) */}
              {showAddressForm && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#101828] mb-1">
                        Address Label
                      </label>
                      <select
                        value={form.label}
                        onChange={(e) => setForm({ ...form, label: e.target.value })}
                        className={fieldClass('label')}
                      >
                        <option value="Home">Home</option>
                        <option value="Office">Office</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#101828] mb-1">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        value={form.customerName}
                        onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                        className={fieldClass('customerName')}
                        placeholder="Recipient full name"
                      />
                      {errors.customerName && (
                        <p className="mt-1 text-xs text-[#EF4444]">{errors.customerName}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#101828] mb-1">
                        Email Address *
                      </label>
                      <input
                        type="email"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        className={fieldClass('email')}
                        placeholder="you@example.com"
                      />
                      {errors.email && (
                        <p className="mt-1 text-xs text-[#EF4444]">{errors.email}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#101828] mb-1">
                        Phone Number *
                      </label>
                      <input
                        type="tel"
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        className={fieldClass('phone')}
                        placeholder="+91 98200 12345"
                      />
                      {errors.phone && (
                        <p className="mt-1 text-xs text-[#EF4444]">{errors.phone}</p>
                      )}
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-[#101828] mb-1">
                        Shipping Address *
                      </label>
                      <input
                        type="text"
                        value={form.addressLine}
                        onChange={(e) => setForm({ ...form, addressLine: e.target.value })}
                        className={fieldClass('addressLine')}
                        placeholder="House / Flat No., Building, Street"
                      />
                      {errors.addressLine && (
                        <p className="mt-1 text-xs text-[#EF4444]">{errors.addressLine}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#101828] mb-1">
                        City *
                      </label>
                      <input
                        type="text"
                        value={form.city}
                        onChange={(e) => setForm({ ...form, city: e.target.value })}
                        className={fieldClass('city')}
                        placeholder="City"
                      />
                      {errors.city && (
                        <p className="mt-1 text-xs text-[#EF4444]">{errors.city}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#101828] mb-1">
                        State *
                      </label>
                      <input
                        type="text"
                        value={form.state}
                        onChange={(e) => setForm({ ...form, state: e.target.value })}
                        className={fieldClass('state')}
                        placeholder="State"
                      />
                      {errors.state && (
                        <p className="mt-1 text-xs text-[#EF4444]">{errors.state}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#101828] mb-1">
                        PIN Code *
                      </label>
                      <input
                        type="text"
                        maxLength={6}
                        value={form.pinCode}
                        onChange={(e) => setForm({ ...form, pinCode: e.target.value })}
                        className={fieldClass('pinCode')}
                        placeholder="6-digit PIN"
                      />
                      {errors.pinCode && (
                        <p className="mt-1 text-xs text-[#EF4444]">{errors.pinCode}</p>
                      )}
                    </div>
                  </div>

                  {addingNewAddress && (
                    <div className="flex flex-wrap items-center gap-3 pt-2">
                      <button
                        type="button"
                        disabled={savingAddress}
                        onClick={handleSaveNewAddress}
                        className="rounded-xl bg-[#101828] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#2563EB] disabled:opacity-60 transition-colors"
                      >
                        {savingAddress ? 'Saving Address...' : 'Save & Deliver Here'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAddingNewAddress(false)
                          setErrors({})
                        }}
                        className="rounded-xl border border-[#E5E7EB] px-4 py-2.5 text-xs font-semibold text-[#667085] hover:bg-[#F5F7FA]"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Payment Options */}
            <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-[#101828]">
                  2. Payment Method
                </h2>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#16A34A]">
                  <Lock className="h-3.5 w-3.5" />
                  {form.paymentMethod === 'Razorpay' ? 'Razorpay Secured' : 'Secure Checkout'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  {
                    id: 'UPI',
                    label: 'UPI Payment',
                    desc: 'GPay / PhonePe / Paytm',
                    icon: Smartphone,
                  },
                  {
                    id: 'Razorpay',
                    label: 'Razorpay',
                    desc: 'UPI, Cards, Net Banking & Wallets',
                    icon: CreditCard,
                  },
                  {
                    id: 'Cash on Delivery',
                    label: 'Cash on Delivery',
                    desc: 'Pay at doorstep',
                    icon: Banknote,
                  },
                ].map(({ id, label, desc, icon: Icon }) => {
                  const active = form.paymentMethod === id
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setForm({ ...form, paymentMethod: id })
                        setPaymentError('')
                        setErrors((prev) => {
                          if (!prev.upiId) return prev
                          const next = { ...prev }
                          delete next.upiId
                          return next
                        })
                      }}
                      className={`rounded-xl border p-3.5 text-left transition-all ${
                        active
                          ? 'border-[#2563EB] bg-blue-50/70 ring-1 ring-[#2563EB]'
                          : 'border-[#E5E7EB] bg-white hover:bg-[#F5F7FA]'
                      }`}
                    >
                      <Icon
                        className={`h-5 w-5 mb-2 ${
                          active ? 'text-[#2563EB]' : 'text-[#667085]'
                        }`}
                      />
                      <p className="text-xs font-bold text-[#101828]">{label}</p>
                      <p className="text-[11px] text-[#667085] mt-0.5">{desc}</p>
                    </button>
                  )
                })}
              </div>

              {form.paymentMethod === 'UPI' && (
                <div className="pt-2">
                  <label className="block text-xs font-semibold text-[#101828] mb-1">
                    Enter UPI ID
                  </label>
                  <input
                    type="text"
                    value={form.upiId}
                    onChange={(e) => setForm({ ...form, upiId: e.target.value })}
                    className={fieldClass('upiId')}
                    placeholder="yourname@okaxis"
                  />
                  {errors.upiId && (
                    <p className="mt-1 text-xs text-[#EF4444]">{errors.upiId}</p>
                  )}
                </div>
              )}

              {form.paymentMethod === 'Razorpay' && (
                <div className="rounded-xl border border-[#DBEAFE] bg-[#EFF6FF] p-3.5 text-xs text-[#1E40AF]">
                  You will be securely prompted by <strong>Razorpay Standard Checkout</strong> for
                  NEXORA after clicking <strong>Place Order</strong>. Supports UPI, Visa / Mastercard
                  / RuPay, Net Banking, and Wallets in INR.
                </div>
              )}

              {form.paymentMethod === 'Razorpay' && paymentError && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 space-y-2.5">
                  <div className="flex items-start gap-2.5 text-xs text-red-700">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold">Payment Not Completed</p>
                      <p className="mt-0.5">{paymentError}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={submitting || verifyingPayment}
                    onClick={launchRazorpayCheckout}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-60"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Retry Payment
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Right: Order Summary */}
          <aside className="lg:col-span-5 rounded-2xl border border-[#E5E7EB] bg-white p-6 space-y-5 sticky top-28">
            <h2 className="text-lg font-bold text-[#101828]">Order Summary</h2>

            <div className="divide-y divide-[#E5E7EB] max-h-72 overflow-y-auto pr-1">
              {items.map((item) => (
                <div key={item.key} className="py-3 flex items-center gap-3">
                  <ProductImage
                    src={item.image || item.product.images?.[0]}
                    alt={`${item.product.name} - ${item.color}`}
                    category={item.product.category}
                    className="h-14 w-14 rounded-lg p-1.5 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-[#101828] truncate">
                      {item.product.name}
                    </p>
                    <p className="text-[11px] text-[#667085]">
                      Qty: {item.quantity} · {item.color}
                    </p>
                  </div>
                  <span className="text-xs font-bold text-[#101828] shrink-0">
                    {formatCurrency(item.lineTotal)}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-2.5 pt-4 border-t border-[#E5E7EB] text-sm">
              <div className="flex justify-between text-[#667085]">
                <span>Subtotal</span>
                <span className="font-semibold text-[#101828]">
                  {formatCurrency(subtotal)}
                </span>
              </div>
              {couponDiscount > 0 && (
                <div className="flex justify-between text-[#16A34A]">
                  <span>Coupon Discount</span>
                  <span className="font-semibold">-{formatCurrency(couponDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#667085]">
                <span>Shipping</span>
                <span className="font-semibold text-[#101828]">
                  {shippingFee === 0 ? (
                    <span className="text-[#16A34A]">FREE</span>
                  ) : (
                    formatCurrency(shippingFee)
                  )}
                </span>
              </div>
            </div>

            <div className="pt-4 border-t border-[#E5E7EB] flex items-center justify-between">
              <span className="text-base font-bold text-[#101828]">Final Amount</span>
              <span className="text-2xl font-extrabold text-[#101828]">
                {formatCurrency(total)}
              </span>
            </div>

            <button
              type="submit"
              disabled={submitting || verifyingPayment}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#2563EB] py-3.5 text-sm font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-60 transition-all shadow-sm"
            >
              <span>
                {verifyingPayment
                  ? 'Verifying Payment...'
                  : submitting
                    ? form.paymentMethod === 'Razorpay'
                      ? 'Opening Razorpay...'
                      : 'Confirming Order...'
                    : form.paymentMethod === 'Razorpay' && paymentError
                      ? 'Retry Payment'
                      : 'Place Order'}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>

            <p className="flex items-center justify-center gap-1.5 text-xs text-[#667085]">
              <ShieldCheck className="h-4 w-4 text-[#16A34A]" />
              100% Genuine Products & Verified Warranty
            </p>
          </aside>
        </form>
      </div>
    </div>
  )
}
