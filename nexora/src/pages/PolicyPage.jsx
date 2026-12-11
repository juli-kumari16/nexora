import Breadcrumbs from '../components/common/Breadcrumbs'

export default function PolicyPage({ type = 'privacy' }) {
  const isPrivacy = type === 'privacy'
  const title = isPrivacy ? 'Privacy Policy' : 'Terms & Conditions'

  return (
    <div className="bg-[#F5F7FA] min-h-screen py-8 sm:py-12">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs items={[{ label: title }]} />
        <div className="mt-4 rounded-2xl border border-[#E5E7EB] bg-white p-6 sm:p-10 space-y-6">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#101828]">
            {title}
          </h1>
          <p className="text-sm text-[#667085]">
            Last updated: December 2026 · NEXORA Electronics Pvt. Ltd.
          </p>

          {isPrivacy ? (
            <div className="space-y-4 text-sm text-[#667085] leading-relaxed">
              <p>
                NEXORA respects your privacy. All shopping cart, wishlist, comparison, and demo order data in this storefront is stored locally in your browser&rsquo;s LocalStorage and is never transmitted to unauthorized third parties.
              </p>
              <h2 className="text-base font-bold text-[#101828] pt-2">
                Information We Collect
              </h2>
              <p>
                When you simulate checkout, register an account, or submit a review, your name, email, and delivery details are saved locally to enable order tracking and account management.
              </p>
              <h2 className="text-base font-bold text-[#101828] pt-2">
                Your Control
              </h2>
              <p>
                You can clear your saved cart, wishlist, addresses, or reset demo catalog settings at any time from your account or browser storage.
              </p>
            </div>
          ) : (
            <div className="space-y-4 text-sm text-[#667085] leading-relaxed">
              <p>
                Welcome to NEXORA. By browsing or placing simulated orders on this storefront, you agree to the standard terms governing pricing, warranty coverage, and returns.
              </p>
              <h2 className="text-base font-bold text-[#101828] pt-2">
                Pricing & Availability
              </h2>
              <p>
                All listed prices are in Indian Rupees (INR) inclusive of applicable taxes. Stock levels update dynamically and are subject to availability.
              </p>
              <h2 className="text-base font-bold text-[#101828] pt-2">
                Warranty & Returns
              </h2>
              <p>
                Products carry official brand warranties and a 7-day replacement window for verified transit or hardware defects.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
