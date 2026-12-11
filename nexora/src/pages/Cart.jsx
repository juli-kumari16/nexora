import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  Tag,
  ArrowRight,
  Truck,
  X,
} from 'lucide-react'
import { useCart } from '../context/CartContext'
import { DEMO_COUPONS } from '../utils/storeHelpers'
import Breadcrumbs from '../components/common/Breadcrumbs'
import ProductImage from '../components/common/ProductImage'
import { formatCurrency } from '../utils/formatters'

export default function Cart() {
  const {
    items,
    totalItems,
    subtotal,
    productSavings,
    couponDiscount,
    appliedCoupon,
    shippingFee,
    total,
    updateQuantity,
    removeFromCart,
    applyCoupon,
    removeCoupon,
  } = useCart()

  const [couponInput, setCouponInput] = useState('')
  const [couponFeedback, setCouponFeedback] = useState('')

  const handleApplyCoupon = async (e) => {
    e.preventDefault()
    const res = await applyCoupon(couponInput)
    setCouponFeedback(res.message)
    if (res.ok) setCouponInput('')
  }

  return (
    <div className="bg-[#F5F7FA] min-h-screen py-8 sm:py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs items={[{ label: 'Shopping Cart' }]} />

        <div className="mt-4 mb-8 flex items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#101828]">
              Shopping Cart
            </h1>
            <p className="mt-1 text-sm text-[#667085]">
              {totalItems} {totalItems === 1 ? 'item' : 'items'} in your cart
            </p>
          </div>
          <Link
            to="/shop"
            className="text-sm font-semibold text-[#2563EB] hover:underline"
          >
            Continue Shopping →
          </Link>
        </div>

        {items.length === 0 ? (
          <div className="rounded-2xl border border-[#E5E7EB] bg-white py-16 px-6 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-[#2563EB]">
              <ShoppingBag className="h-7 w-7" />
            </div>
            <h2 className="text-xl font-bold text-[#101828]">Your cart is empty</h2>
            <p className="mt-1.5 text-sm text-[#667085] max-w-md mx-auto">
              Discover flagship smartphones, ultrabooks, ANC headphones, and smart workspace accessories.
            </p>
            <Link
              to="/shop"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
            >
              Start Shopping
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Cart Items List */}
            <div className="lg:col-span-8 space-y-4">
              {items.map((item) => (
                <div
                  key={item.key}
                  className="rounded-2xl border border-[#E5E7EB] bg-white p-4 sm:p-5 flex flex-col sm:flex-row gap-4 sm:items-center"
                >
                  <Link
                    to={`/product/${item.product.id}`}
                    className="h-24 w-24 shrink-0 rounded-xl bg-[#F5F7FA] p-2.5 mx-auto sm:mx-0"
                  >
                    <ProductImage
                      src={item.image || item.product.images?.[0]}
                      alt={`${item.product.name} - ${item.color}`}
                      category={item.product.category}
                      className="h-full w-full"
                    />
                  </Link>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#2563EB]">
                          {item.product.brand}
                        </span>
                        <Link
                          to={`/product/${item.product.id}`}
                          className="block text-base font-bold text-[#101828] hover:text-[#2563EB]"
                        >
                          {item.product.name}
                        </Link>
                        <p className="mt-1 text-xs text-[#667085]">
                          Color: <span className="font-medium text-[#101828]">{item.color}</span> · Option:{' '}
                          <span className="font-medium text-[#101828]">{item.variant}</span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.key)}
                        aria-label={`Remove ${item.product.name}`}
                        className="rounded-lg p-1.5 text-[#667085] hover:bg-red-50 hover:text-[#EF4444] transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                      <div className="inline-flex items-center rounded-lg border border-[#E5E7EB] bg-[#F5F7FA]">
                        <button
                          type="button"
                          disabled={item.quantity <= 1}
                          onClick={() => updateQuantity(item.key, item.quantity - 1)}
                          aria-label="Decrease quantity"
                          className="p-2 text-[#101828] disabled:opacity-40 hover:text-[#2563EB]"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-9 text-center text-sm font-bold text-[#101828]">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          disabled={item.quantity >= (item.availableStock ?? item.product.stock)}
                          onClick={() => updateQuantity(item.key, item.quantity + 1)}
                          aria-label="Increase quantity"
                          className="p-2 text-[#101828] disabled:opacity-40 hover:text-[#2563EB]"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="text-right">
                        <p className="text-base font-extrabold text-[#101828]">
                          {formatCurrency(item.lineTotal)}
                        </p>
                        {item.quantity > 1 && (
                          <p className="text-xs text-[#667085]">
                            {formatCurrency(item.unitPrice ?? item.product.price)} each
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Order Summary & Coupons */}
            <aside className="lg:col-span-4 rounded-2xl border border-[#E5E7EB] bg-white p-6 space-y-5 sticky top-28">
              <h2 className="text-lg font-bold text-[#101828]">Order Summary</h2>

              {/* Coupon Box */}
              <div className="space-y-2.5">
                <form onSubmit={handleApplyCoupon} className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#667085]" />
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder="Promo code"
                      className="w-full rounded-xl border border-[#E5E7EB] bg-[#F5F7FA] py-2 pl-9 pr-3 text-sm uppercase text-[#101828] outline-none focus:border-[#2563EB] focus:bg-white"
                    />
                  </div>
                  <button
                    type="submit"
                    className="rounded-xl bg-[#101828] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2563EB] transition-colors"
                  >
                    Apply
                  </button>
                </form>

                {appliedCoupon && (
                  <div className="flex items-center justify-between rounded-lg bg-green-50 border border-[#16A34A]/25 px-3 py-2 text-xs font-semibold text-[#16A34A]">
                    <span>Code {appliedCoupon} applied</span>
                    <button type="button" onClick={removeCoupon}>
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}

                {couponFeedback && !appliedCoupon && (
                  <p className="text-xs text-[#EF4444]">{couponFeedback}</p>
                )}

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {Object.keys(DEMO_COUPONS).map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={async () => {
                        setCouponInput(code)
                        const res = await applyCoupon(code)
                        setCouponFeedback(res.message)
                        if (res.ok) setCouponInput('')
                      }}
                      className="rounded-md border border-dashed border-[#2563EB]/40 bg-blue-50/50 px-2 py-0.5 text-[11px] font-semibold text-[#2563EB] hover:bg-blue-50"
                    >
                      Try {code}
                    </button>
                  ))}
                </div>
              </div>

              {/* Breakdown */}
              <div className="space-y-3 pt-4 border-t border-[#E5E7EB] text-sm">
                <div className="flex justify-between text-[#667085]">
                  <span>Subtotal ({totalItems} items)</span>
                  <span className="font-semibold text-[#101828]">
                    {formatCurrency(subtotal)}
                  </span>
                </div>
                {productSavings > 0 && (
                  <div className="flex justify-between text-[#16A34A]">
                    <span>Catalog Savings</span>
                    <span className="font-semibold">-{formatCurrency(productSavings)}</span>
                  </div>
                )}
                {couponDiscount > 0 && (
                  <div className="flex justify-between text-[#16A34A]">
                    <span>Coupon ({appliedCoupon})</span>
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
                <span className="text-base font-bold text-[#101828]">Total Amount</span>
                <span className="text-xl font-extrabold text-[#101828]">
                  {formatCurrency(total)}
                </span>
              </div>

              {shippingFee === 0 ? (
                <div className="flex items-center gap-2 rounded-xl bg-green-50 px-3 py-2 text-xs font-medium text-[#16A34A]">
                  <Truck className="h-4 w-4 shrink-0" />
                  <span>Unlocked Free Express Shipping!</span>
                </div>
              ) : (
                <p className="text-xs text-[#667085]">
                  Add {formatCurrency(999 - (subtotal - couponDiscount))} more for Free Shipping.
                </p>
              )}

              <Link
                to="/checkout"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#2563EB] py-3.5 text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors shadow-sm"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="h-4 w-4" />
              </Link>

              <Link
                to="/shop"
                className="block w-full text-center text-xs font-semibold text-[#667085] hover:text-[#101828]"
              >
                Continue Shopping
              </Link>
            </aside>
          </div>
        )}
      </div>
    </div>
  )
}
