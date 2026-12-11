import { Link } from 'react-router-dom'
import { ArrowRight, Zap } from 'lucide-react'
import { useProducts } from '../../context/ProductContext'

export default function PromoBanner() {
  const { banners } = useProducts()
  const promo = banners?.promoBanner

  if (!promo) return null

  return (
    <section className="py-6 sm:py-10 bg-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-2xl bg-[#101828] border border-slate-800 shadow-lg">
          <img
            src={promo.image}
            alt={promo.headline}
            className="absolute inset-0 h-full w-full object-cover object-right opacity-85"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#101828] via-[#101828]/90 to-[#101828]/25" />

          <div className="relative z-10 px-6 py-12 sm:px-12 sm:py-16 lg:px-16 max-w-xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2563EB]/20 border border-[#2563EB]/40 px-3 py-1 text-xs font-semibold text-[#93C5FD] mb-4">
              <Zap className="h-3.5 w-3.5" />
              {promo.eyebrow || 'DESK & POWER ESSENTIALS'}
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white mb-3">
              {promo.headline}
            </h2>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed mb-7">
              {promo.description}
            </p>
            <Link
              to={promo.ctaLink || '/category/accessories'}
              className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-all shadow-sm"
            >
              <span>{promo.ctaText || 'Shop Accessories'}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
