import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import { useProducts } from '../../context/ProductContext'

function BrandRow({ brands, products, direction = 'rtl', rowId }) {
  // Repeat 4x per half (8x total) so each half exceeds ultrawide screens for a seamless -50% / 0% loop
  const repeatedBrands = useMemo(() => {
    if (!brands.length) return []
    return [0, 1, 2, 3, 4, 5, 6, 7].flatMap((repeatIdx) =>
      brands.map((brand) => ({
        brand,
        uniqueKey: `${rowId}-${brand.id}-rep-${repeatIdx}`,
      }))
    )
  }, [brands, rowId])

  if (!brands.length) return null

  return (
    <div className="brand-marquee-row relative overflow-hidden py-1">
      {/* Subtle left/right edge fade matching section background (#F5F7FA) */}
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-8 sm:w-14 bg-gradient-to-r from-[#F5F7FA] to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-8 sm:w-14 bg-gradient-to-l from-[#F5F7FA] to-transparent" />

      <div
        className={`brand-marquee-track flex flex-nowrap w-max ${
          direction === 'ltr' ? 'brand-marquee-ltr' : 'brand-marquee-rtl'
        }`}
      >
        {repeatedBrands.map(({ brand, uniqueKey }) => {
          const count = products.filter(
            (p) => p.brand.toLowerCase() === brand.name.toLowerCase()
          ).length
          return (
            <Link
              key={uniqueKey}
              to={`/shop?brand=${encodeURIComponent(brand.name)}`}
              className="group mr-3 sm:mr-4 flex w-[132px] sm:w-[152px] lg:w-[168px] shrink-0 flex-col items-center justify-center rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-4 text-center transition-all duration-200 hover:-translate-y-0.5 hover:border-[#2563EB]/40 hover:shadow-md"
            >
              <div className="mb-2.5 flex h-11 w-11 items-center justify-center rounded-xl bg-[#F5F7FA] border border-[#E5E7EB] text-sm font-extrabold tracking-tight text-[#101828] group-hover:bg-[#2563EB] group-hover:text-white group-hover:border-[#2563EB] transition-colors">
                {brand.monogram || brand.name.slice(0, 2).toUpperCase()}
              </div>
              <span className="text-sm font-bold text-[#101828] group-hover:text-[#2563EB] transition-colors">
                {brand.name}
              </span>
              <span className="mt-0.5 text-[11px] text-[#667085]">
                {count} {count === 1 ? 'Product' : 'Products'}
              </span>
            </Link>
          )
        })}
      </div>
    </div>
  )
}

export default function BrandStrip() {
  const { brands, products } = useProducts()

  const { row1Brands, row2Brands } = useMemo(() => {
    const mid = Math.ceil(brands.length / 2)
    return {
      row1Brands: brands.slice(0, mid),
      row2Brands: brands.slice(mid),
    }
  }, [brands])

  return (
    <section className="py-12 sm:py-16 bg-[#F5F7FA] border-y border-[#E5E7EB]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#2563EB] mb-1.5">
              Authorized Flagship Partners
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#101828]">
              Shop by Brand
            </h2>
          </div>
          <Link
            to="/shop"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] hover:text-[#1D4ED8]"
          >
            All Brands
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="space-y-3 sm:space-y-4">
          {/* Row 1: Right to Left */}
          <BrandRow
            rowId="row1"
            brands={row1Brands}
            products={products}
            direction="rtl"
          />
          {/* Row 2: Left to Right */}
          <BrandRow
            rowId="row2"
            brands={row2Brands}
            products={products}
            direction="ltr"
          />
        </div>
      </div>
    </section>
  )
}
