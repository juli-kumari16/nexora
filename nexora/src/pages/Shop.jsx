import { useMemo, useState } from 'react'
import { useSearchParams, useLocation } from 'react-router-dom'
import { Search, SlidersHorizontal, X, PackageX } from 'lucide-react'
import { useProducts } from '../context/ProductContext'
import Breadcrumbs from '../components/common/Breadcrumbs'
import ProductCard from '../components/products/ProductCard'
import FilterSidebar from '../components/products/FilterSidebar'
import { formatCurrency } from '../utils/formatters'
import { applyProductSort, SORT_OPTIONS } from '../utils/storeHelpers'

const DEFAULT_FILTERS = {
  categories: [],
  brands: [],
  minPrice: 0,
  maxPrice: 500000,
  minRating: 0,
  minDiscount: 0,
  inStockOnly: false,
  specs: {},
}

function ShopContent({ searchParams, setSearchParams }) {
  const { products, categories } = useProducts()

  const urlQuery = searchParams.get('q') || ''
  const urlBrand = searchParams.get('brand') || ''
  const urlSort = searchParams.get('sort') || 'recommended'
  const urlDeals = searchParams.get('deals') === 'true'

  const [searchText, setSearchText] = useState(urlQuery)
  const [sortBy, setSortBy] = useState(urlSort)
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false)
  const [visibleCount, setVisibleCount] = useState(12)

  const [filters, setFilters] = useState(() => ({
    ...DEFAULT_FILTERS,
    brands: urlBrand ? [urlBrand] : [],
    minDiscount: urlDeals ? 15 : 0,
  }))

  const allBrands = useMemo(
    () => Array.from(new Set(products.map((p) => p.brand))).sort(),
    [products]
  )

  const filteredProducts = useMemo(() => {
    const q = searchText.trim().toLowerCase()
    const matched = products.filter((p) => {
      if (q) {
        const hit =
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          (p.description && p.description.toLowerCase().includes(q))
        if (!hit) return false
      }
      if (filters.categories.length > 0 && !filters.categories.includes(p.category)) {
        return false
      }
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
      return true
    })

    return applyProductSort(matched, sortBy)
  }, [products, searchText, filters, sortBy])

  const visibleProducts = filteredProducts.slice(0, visibleCount)

  const clearAll = () => {
    setFilters(DEFAULT_FILTERS)
    setSearchText('')
    setSortBy('recommended')
    setSearchParams({})
    setVisibleCount(12)
  }

  const activeChips = []
  if (searchText.trim()) {
    activeChips.push({
      key: 'search',
      label: `Search: "${searchText}"`,
      onRemove: () => {
        setSearchText('')
        const next = new URLSearchParams(searchParams)
        next.delete('q')
        setSearchParams(next)
      },
    })
  }
  filters.categories.forEach((cat) => {
    activeChips.push({
      key: `cat-${cat}`,
      label: `Category: ${cat}`,
      onRemove: () =>
        setFilters((prev) => ({
          ...prev,
          categories: prev.categories.filter((c) => c !== cat),
        })),
    })
  })
  filters.brands.forEach((b) => {
    activeChips.push({
      key: `brand-${b}`,
      label: `Brand: ${b}`,
      onRemove: () =>
        setFilters((prev) => ({
          ...prev,
          brands: prev.brands.filter((item) => item !== b),
        })),
    })
  })
  if (filters.minPrice > 0 || filters.maxPrice < 500000) {
    activeChips.push({
      key: 'price',
      label: `${formatCurrency(filters.minPrice)} – ${formatCurrency(filters.maxPrice)}`,
      onRemove: () =>
        setFilters((prev) => ({ ...prev, minPrice: 0, maxPrice: 500000 })),
    })
  }
  if (filters.minRating > 0) {
    activeChips.push({
      key: 'rating',
      label: `${filters.minRating}★ & above`,
      onRemove: () => setFilters((prev) => ({ ...prev, minRating: 0 })),
    })
  }
  if (filters.minDiscount > 0) {
    activeChips.push({
      key: 'discount',
      label: `${filters.minDiscount}%+ Off`,
      onRemove: () => setFilters((prev) => ({ ...prev, minDiscount: 0 })),
    })
  }
  if (filters.inStockOnly) {
    activeChips.push({
      key: 'stock',
      label: 'In Stock Only',
      onRemove: () => setFilters((prev) => ({ ...prev, inStockOnly: false })),
    })
  }

  return (
    <div className="bg-[#F5F7FA] min-h-screen py-8 sm:py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs items={[{ label: urlDeals ? 'Flash Deals' : 'Shop All Products' }]} />

        <div className="mt-4 mb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#101828]">
              {urlDeals ? 'Hot Tech Deals & Offers' : 'All Electronics'}
            </h1>
            <p className="mt-1 text-sm text-[#667085]">
              Showing <span className="font-semibold text-[#101828]">{filteredProducts.length}</span>{' '}
              {filteredProducts.length === 1 ? 'product' : 'products'} across verified brands
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#667085]" />
              <input
                type="search"
                value={searchText}
                onChange={(e) => {
                  setSearchText(e.target.value)
                  setVisibleCount(12)
                }}
                placeholder="Filter by keyword..."
                className="w-full rounded-xl border border-[#E5E7EB] bg-white py-2 pl-9 pr-3 text-sm text-[#101828] outline-none focus:border-[#2563EB]"
              />
            </div>

            <button
              type="button"
              onClick={() => setMobileFilterOpen(true)}
              className="lg:hidden inline-flex items-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-4 py-2 text-sm font-semibold text-[#101828]"
            >
              <SlidersHorizontal className="h-4 w-4" />
              Filters
            </button>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort products"
              className="rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2 text-sm font-medium text-[#101828] outline-none focus:border-[#2563EB]"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  Sort: {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {activeChips.length > 0 && (
          <div className="mb-6 flex flex-wrap items-center gap-2">
            {activeChips.map((chip) => (
              <span
                key={chip.key}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#2563EB]/25 bg-blue-50 px-3 py-1 text-xs font-semibold text-[#2563EB]"
              >
                <span>{chip.label}</span>
                <button
                  type="button"
                  onClick={chip.onRemove}
                  aria-label={`Remove ${chip.label}`}
                  className="rounded-full p-0.5 hover:bg-[#2563EB]/15"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
            <button
              type="button"
              onClick={clearAll}
              className="text-xs font-semibold text-[#667085] hover:text-[#101828] underline ml-1"
            >
              Clear All
            </button>
          </div>
        )}

        <div className="flex gap-6 items-start">
          <FilterSidebar
            filters={filters}
            setFilters={(updater) => {
              setFilters(updater)
              setVisibleCount(12)
            }}
            availableCategories={categories}
            availableBrands={allBrands}
            onClearAll={clearAll}
            isMobileOpen={mobileFilterOpen}
            onCloseMobile={() => setMobileFilterOpen(false)}
          />

          <div className="flex-1 min-w-0">
            {visibleProducts.length > 0 ? (
              <>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3.5 sm:gap-5">
                  {visibleProducts.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>

                {visibleCount < filteredProducts.length && (
                  <div className="mt-10 text-center">
                    <button
                      type="button"
                      onClick={() => setVisibleCount((prev) => prev + 12)}
                      className="inline-flex items-center justify-center rounded-xl border border-[#E5E7EB] bg-white px-7 py-3 text-sm font-semibold text-[#101828] hover:border-[#2563EB] hover:text-[#2563EB] transition-colors shadow-sm"
                    >
                      Load More Products ({filteredProducts.length - visibleCount} remaining)
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="rounded-2xl border border-[#E5E7EB] bg-white py-16 px-6 text-center">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F5F7FA] text-[#667085]">
                  <PackageX className="h-7 w-7" />
                </div>
                <h2 className="text-lg font-bold text-[#101828]">
                  No matching products found
                </h2>
                <p className="mt-1.5 text-sm text-[#667085] max-w-md mx-auto">
                  Try adjusting your price range, clearing selected brands, or searching for another device.
                </p>
                <button
                  type="button"
                  onClick={clearAll}
                  className="mt-5 inline-flex items-center justify-center rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors"
                >
                  Clear All Filters
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default function Shop() {
  const [searchParams, setSearchParams] = useSearchParams()
  const location = useLocation()
  return (
    <ShopContent
      key={location.search}
      searchParams={searchParams}
      setSearchParams={setSearchParams}
    />
  )
}
