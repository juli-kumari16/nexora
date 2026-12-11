import { Truck, ShieldCheck, BadgeCheck, Headphones } from 'lucide-react'

const BENEFITS = [
  {
    icon: Truck,
    title: 'Fast & Reliable Delivery',
    description:
      'Same-day dispatch on in-stock orders with free shipping nationwide above ₹999.',
  },
  {
    icon: ShieldCheck,
    title: 'Secure Shopping',
    description:
      'Protected UPI, card, and COD checkout with encrypted order verification.',
  },
  {
    icon: BadgeCheck,
    title: 'Genuine Products',
    description:
      '100% sealed, brand-authorized electronics covered by official manufacturer warranty.',
  },
  {
    icon: Headphones,
    title: 'Customer Support',
    description:
      'Dedicated tech specialists available 6 days a week for setup, returns, and advice.',
  },
]

export default function ServiceBenefits() {
  return (
    <section className="py-12 sm:py-16 bg-[#F5F7FA] border-y border-[#E5E7EB]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <p className="text-xs font-bold uppercase tracking-wider text-[#2563EB] mb-1.5">
            The NEXORA Standard
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#101828]">
            Why Shop With NEXORA
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {BENEFITS.map(({ icon: Icon, title, description }) => (
            <div
              key={title}
              className="rounded-xl border border-[#E5E7EB] bg-white p-6 transition-all hover:border-[#2563EB]/40 hover:shadow-sm"
            >
              <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB]">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-[#101828] mb-2">{title}</h3>
              <p className="text-sm text-[#667085] leading-relaxed">{description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
