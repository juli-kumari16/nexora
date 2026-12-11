import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ChevronDown } from 'lucide-react'
import Breadcrumbs from '../components/common/Breadcrumbs'

const FAQ_DATA = {
  Orders: [
    {
      q: 'How can I track my NEXORA order?',
      a: 'Use the Track Order page in the header or footer and enter your Order ID (for example NX-84921) to view real-time fulfillment milestones.',
    },
    {
      q: 'Can I modify or cancel my order after placing it?',
      a: 'Orders can be cancelled or edited from your Account Orders tab before they move to the Shipped stage.',
    },
  ],
  Payments: [
    {
      q: 'What payment methods does NEXORA support?',
      a: 'We support UPI (Google Pay, PhonePe, Paytm), Debit and Credit Cards (Visa, Mastercard, RuPay), and Cash on Delivery across eligible PIN codes.',
    },
    {
      q: 'How do promo codes like NEXORA10 work?',
      a: 'Apply valid coupon codes directly inside your Shopping Cart before proceeding to Checkout. Discounts apply automatically to the order summary.',
    },
  ],
  Shipping: [
    {
      q: 'When do I qualify for free shipping?',
      a: 'All orders above ₹999 automatically receive free express insured shipping. Orders under ₹999 carry a flat ₹99 delivery fee.',
    },
    {
      q: 'How long does delivery take?',
      a: 'Metro cities typically receive dispatch within 24–48 hours. Non-metro locations take 3–5 business days.',
    },
  ],
  Returns: [
    {
      q: 'What is NEXORA’s return and replacement policy?',
      a: 'We offer a hassle-free 7-day replacement or refund for sealed defects, transit damage, or incorrect items delivered.',
    },
    {
      q: 'How long do refunds take to reflect?',
      a: 'Once picked up and inspected, UPI and card refunds are processed within 3–5 business days.',
    },
  ],
  Products: [
    {
      q: 'Are all electronics sold on NEXORA brand-authorized?',
      a: 'Yes. Every device is 100% genuine, factory-sealed, and eligible for official manufacturer warranty across India.',
    },
    {
      q: 'Can I compare specs across different brands?',
      a: 'Yes! Click the Compare icon on up to 3 products and open the Compare page to highlight spec differences side-by-side.',
    },
  ],
  Account: [
    {
      q: 'Do I need an account to save my wishlist or cart?',
      a: 'Your cart, wishlist, and comparison list persist automatically in your browser. Signing in syncs your order history and saved addresses.',
    },
  ],
}

export default function FAQ() {
  const [searchParams] = useSearchParams()
  const initialTab =
    searchParams.get('tab') === 'returns' ? 'Returns' : 'Orders'

  const categories = Object.keys(FAQ_DATA)
  const [activeCategory, setActiveCategory] = useState(initialTab)
  const [openIdx, setOpenIdx] = useState(0)

  const items = FAQ_DATA[activeCategory] || []

  return (
    <div className="bg-[#F5F7FA] min-h-screen py-8 sm:py-12">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs items={[{ label: 'FAQ' }]} />

        <div className="mt-4 mb-8">
          <h1 className="text-3xl font-extrabold tracking-tight text-[#101828]">
            Frequently Asked Questions
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#667085]">
            Clear answers on orders, payments, shipping, warranty, and returns.
          </p>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap gap-2 mb-6">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setActiveCategory(cat)
                setOpenIdx(0)
              }}
              className={`rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold transition-all ${
                activeCategory === cat
                  ? 'bg-[#2563EB] text-white shadow-xs'
                  : 'border border-[#E5E7EB] bg-white text-[#101828] hover:border-[#2563EB]/40'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Accordion */}
        <div className="space-y-3">
          {items.map((item, idx) => {
            const isOpen = openIdx === idx
            return (
              <div
                key={item.q}
                className="rounded-2xl border border-[#E5E7EB] bg-white overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? -1 : idx)}
                  className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left"
                >
                  <span className="text-sm sm:text-base font-bold text-[#101828]">
                    {item.q}
                  </span>
                  <ChevronDown
                    className={`h-5 w-5 shrink-0 text-[#667085] transition-transform ${
                      isOpen ? 'rotate-180 text-[#2563EB]' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-6 pb-5 text-sm text-[#667085] leading-relaxed border-t border-[#E5E7EB]/60 pt-3">
                    {item.a}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
