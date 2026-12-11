import { useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { SlidersHorizontal, X, PackageX } from 'lucide-react'
import { useProducts } from '../context/ProductContext'
import { CATEGORY_DETAILS } from '../data/categories'
import Breadcrumbs from '../components/common/Breadcrumbs'
import ProductCard from '../components/products/ProductCard'
import FilterSidebar from '../components/products/FilterSidebar'
import { applyProductSort, SORT_OPTIONS } from '../utils/storeHelpers'
import { formatCurrency } from '../utils/formatters'

const DEFAULT_CAT_FILTERS = {
  brands: [],
  minPrice: 0,
  maxPrice: 500000,
  minRating: 0,
  minDiscount: 0,
  inStockOnly: false,
  specs: {},
}

function CategoryContent({ slug }) {
  const { products } = useProducts()

  const normalizedCategory = useMemo(() => {
    if (slug === 'headphones') return 'audio'
    if (slug === 'wearables') return 'smart-watches'
    return slug
  }, [slug])

  const meta = CATEGORY_DETAILS[slug] ||
    CATEGORY_DETAILS[normalizedCategory] || {
      name: slug?.replace(/-/g, ' ') || 'Category',
      description: 'Explore genuine NEXORA electronics in this department.',
      accent: 'Curated Collection',
    }

  const [sortBy, setSortBy] = useState('recommended')
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false)
  const [filters, setFilters] = useState(() => ({
    ...DEFAULT_CAT_FILTERS,
    specs: slug === 'headphones' ? { Type: ['Headphones'] } : {},
  }))

  const categoryProducts = useMemo(
    () => products.filter((p) => p.category === normalizedCategory),
    [products, normalizedCategory]
  )

  const availableBrands = useMemo(
    () => Array.from(new Set(categoryProducts.map((p) => p.brand))).sort(),
    [categoryProducts]
  )

  const filteredProducts = useMemo(() => {
    const matched = categoryProducts.filter((p) => {
      if (
        filters.brands.length > 0 &&
        !filters.brands.some((b) => b.toLowerCase() === p.brand.toLowerCase())
      ) {
        return false
      }
      if (p.price < filters.minPrice || p.price > filters.maxPrice) {
        return false
      }
      if (filters.minRating > 0 && p.rating < filters.minRating) {
        return false
      }
      if (filters.minDiscount > 0 && (p.discount || 0) < filters.minDiscount) {
        return false
      }
      if (filters.inStockOnly && p.stock <= 0) {
        return false
      }

      for (const [specKey, selectedVals] of Object.entries(filters.specs || {})) {
        if (!selectedVals || selectedVals.length === 0) continue
        const productVal = String(p.specs?.[specKey] || p.subCategory || '').toLowerCase()
        const hit = selectedVals.some((val) => {
          if (val === '3000–4000 mAh') {
            return /3[0-9]{3}|4[0-9]{3}/.test(productVal) && !productVal.includes('5000')
          }
          if (val === 'Integrated') {
            return productVal.includes('integrated') || productVal.includes('arc') || productVal.includes('apple')
          }
          if (val === 'NVIDIA RTX') {
            return productVal.includes('rtx') || productVal.includes('nvidia')
          }
          return productVal.includes(val.toLowerCase())
        })
        if (!hit) return false
      }

      return true
    })

    return applyProductSort(matched, sortBy)
  }, [categoryProducts, filters, sortBy])

  const clearAll = () => {
    setFilters(DEFAULT_CAT_FILTERS)
    setSortBy('recommended')
  }

  const chips = []
  filters.brands.forEach((b) =>
    chips.push({
      key: `b-${b}`,
      label: `Brand: ${b}`,
      onRemove: () =>
        setFilters((prev) => ({
          ...prev,
          brands: prev.brands.filter((i) => i !== b),
        })),
    })
  )
  if (filters.minPrice > 0 || filters.maxPrice < 500000) {
    chips.push({
      key: 'price',
      label: `${formatCurrency(filters.minPrice)} – ${formatCurrency(filters.maxPrice)}`,
      onRemove: () =>
        setFilters((prev) => ({ ...prev, minPrice: 0, maxPrice: 500000 })),
    })
  }
  Object.entries(filters.specs || {}).forEach(([k, list]) =>
    list.forEach((val) =>
      chips.push({
        key: `${k}-${val}`,
        label: `${k}: ${val}`,
        onRemove: () =>
          setFilters((prev) => {
            const nextSpecs = { ...prev.specs }
            const remaining = (nextSpecs[k] || []).filter((x) => x !== val)
            if (remaining.length === 0) delete nextSpecs[k]
            else nextSpecs[k] = remaining
            return { ...prev, specs: nextSpecs }
          }),
      })
    )
  )

  return (
    <div className="bg-[#F5F7FA] min-h-screen py-8 sm:py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs items={[{ label: 'Shop', to: '/shop' }, { label: meta.name }]} />

        <div className="mt-4 mb-8 rounded-2xl border border-[#E5E7EB] bg-white px-6 py-8 sm:px-10 sm:py-10 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-xs">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#2563EB] mb-3">
              {meta.accent}
            </span>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#101828] capitalize">
              {meta.name}
            </h1>
            <p className="mt-2 text-sm sm:text-base text-[#667085] leading-relaxed">
              {meta.description}
            </p>
          </div>
          <div className="shrink-0 rounded-xl bg-[#F5F7FA] border border-[#E5E7EB] px-5 py-3.5 text-center">
            <p className="text-2xl font-extrabold text-[#101828]">
              {filteredProducts.length}
            </p>
            <p className="text-xs font-medium text-[#667085]">Available Models</p>
          </div>
        </div>

        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setMobileFilterOpen(true)}
            className="lg:hidden inline-flex items-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-4 py-2 text-sm font-semibold text-[#101828]"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Category Filters
          </button>

          {chips.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 flex-1">
              {chips.map((chip) => (
                <span
                  key={chip.key}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#2563EB]/25 bg-blue-50 px-3 py-1 text-xs font-semibold text-[#2563EB]"
                >
                  {chip.label}
                  <button type="button" onClick={chip.onRemove}>
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
              <button
                type="button"
                onClick={clearAll}
                className="text-xs font-semibold text-[#667085] hover:text-[#101828] underline"
              >
                Clear All
              </button>
            </div>
          )}

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort category products"
            className="ml-auto rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2 text-sm font-medium text-[#101828] outline-none focus:border-[#2563EB]"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                Sort: {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex gap-6 items-start">
          <FilterSidebar
            filters={filters}
            setFilters={setFilters}
            availableBrands={availableBrands}
            categorySlug={normalizedCategory}
            products={products}
            onClearAll={clearAll}
            isMobileOpen={mobileFilterOpen}
            onCloseMobile={() => setMobileFilterOpen(false)}
          />

          <div className="flex-1 min-w-0">
            {filteredProducts.length > 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3.5 sm:gap-5">
                {filteredProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-[#E5E7EB] bg-white py-16 px-6 text-center">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F5F7FA] text-[#667085]">
                  <PackageX className="h-7 w-7" />
                </div>
                <h2 className="text-lg font-bold text-[#101828]">
                  No {meta.name.toLowerCase()} match these filters
                </h2>
                <p className="mt-1.5 text-sm text-[#667085]">
                  Reset your active filters to view all devices in this category.
                </p>
                <button
                  type="button"
                  onClick={clearAll}
                  className="mt-5 inline-flex items-center justify-center rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
                >
                  Reset Filters
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default function Category() {
  const { slug } = useParams()
  return <CategoryContent key={slug} slug={slug} />
}
