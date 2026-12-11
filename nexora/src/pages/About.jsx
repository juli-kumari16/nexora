import { Link } from 'react-router-dom'
import { Cpu, ShieldCheck, Truck, Award, ArrowRight } from 'lucide-react'
import Breadcrumbs from '../components/common/Breadcrumbs'

export default function About() {
  return (
    <div className="bg-white">
      <div className="bg-[#F5F7FA] border-b border-[#E5E7EB] py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Breadcrumbs items={[{ label: 'About Us' }]} />
          <div className="mt-6 max-w-3xl">
            <span className="inline-flex items-center rounded-full bg-blue-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#2563EB] mb-3">
              About NEXORA
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#101828] leading-tight">
              Built for people who expect more from their technology.
            </h1>
            <p className="mt-4 text-base sm:text-lg text-[#667085] leading-relaxed">
              NEXORA is a modern consumer electronics destination founded to make discovering, comparing, and buying authentic flagship hardware effortless, transparent, and trustworthy.
            </p>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 space-y-16">
        {/* Mission & What We Offer */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="rounded-2xl border border-[#E5E7EB] p-8">
            <h2 className="text-xl font-bold text-[#101828] mb-3">Our Mission</h2>
            <p className="text-sm text-[#667085] leading-relaxed">
              Technology buyers shouldn&rsquo;t have to wade through cluttered marketplaces or questionable third-party listings. Our mission is to curate only verified, official-warranty devices paired with clear side-by-side specification comparisons and dependable doorstep delivery.
            </p>
          </div>
          <div className="rounded-2xl border border-[#E5E7EB] p-8">
            <h2 className="text-xl font-bold text-[#101828] mb-3">What We Offer</h2>
            <p className="text-sm text-[#667085] leading-relaxed">
              From flagship 5G smartphones and M-series developer workstations to studio-grade noise-canceling headphones, mechanical keyboards, esports peripherals, and smart home hubs — every product at NEXORA is sourced directly from authorized brand partners.
            </p>
          </div>
        </div>

        {/* Why Choose NEXORA */}
        <div>
          <h2 className="text-2xl font-bold text-[#101828] mb-6">Why Choose NEXORA</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                icon: ShieldCheck,
                title: '100% Authentic Stock',
                desc: 'Factory-sealed units with verifiable serial numbers and brand warranty.',
              },
              {
                icon: Cpu,
                title: 'Spec-First Shopping',
                desc: 'Smart category filters and side-by-side comparison highlight real differences.',
              },
              {
                icon: Truck,
                title: 'Insured Fast Delivery',
                desc: 'Tamper-evident packaging with live milestone tracking from warehouse to door.',
              },
              {
                icon: Award,
                title: 'Dedicated Tech Support',
                desc: 'Knowledgeable product specialists ready to help before and after purchase.',
              },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="rounded-2xl border border-[#E5E7EB] bg-[#F5F7FA] p-6">
                <Icon className="h-6 w-6 text-[#2563EB] mb-3" />
                <h3 className="text-base font-bold text-[#101828] mb-1.5">{title}</h3>
                <p className="text-sm text-[#667085] leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* CTA Banner */}
        <div className="rounded-2xl bg-[#101828] px-8 py-10 sm:px-12 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            <h2 className="text-2xl font-bold text-white">Ready to upgrade your setup?</h2>
            <p className="mt-1 text-sm text-slate-300">
              Explore our curated collection of smartphones, laptops, audio, and accessories.
            </p>
          </div>
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1D4ED8] shrink-0"
          >
            Explore Catalog <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  )
}
