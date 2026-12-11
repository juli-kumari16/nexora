import { X, RotateCcw } from 'lucide-react'
import { formatCurrency } from '../../utils/formatters'
import { getSpecOptionsForCategory } from '../../utils/storeHelpers'

const PRICE_RANGES = [
  { label: 'All Prices', min: 0, max: 500000 },
  { label: 'Under ₹10,000', min: 0, max: 10000 },
  { label: '₹10,000 – ₹30,000', min: 10000, max: 30000 },
  { label: '₹30,000 – ₹80,000', min: 30000, max: 80000 },
  { label: '₹80,000 – ₹1,30,000', min: 80000, max: 130000 },
  { label: 'Above ₹1,30,000', min: 130000, max: 500000 },
]

export default function FilterSidebar({
  filters,
  setFilters,
  availableCategories = [],
  availableBrands = [],
  categorySlug = null,
  products = [],
  onClearAll,
  isMobileOpen = false,
  onCloseMobile = () => {},
}) {
  const specGroups = categorySlug
    ? getSpecOptionsForCategory(categorySlug, products)
    : []

  const toggleArrayValue = (field, value) => {
    setFilters((prev) => {
      const current = prev[field] || []
      const exists = current.includes(value)
      return {
        ...prev,
        [field]: exists ? current.filter((v) => v !== value) : [...current, value],
      }
    })
  }

  const toggleSpecFilter = (specKey, value) => {
    setFilters((prev) => {
      const currentSpecs = prev.specs || {}
      const existingList = currentSpecs[specKey] || []
      const exists = existingList.includes(value)
      const nextList = exists
        ? existingList.filter((v) => v !== value)
        : [...existingList, value]
      const nextSpecs = { ...currentSpecs }
      if (nextList.length === 0) {
        delete nextSpecs[specKey]
      } else {
        nextSpecs[specKey] = nextList
      }
      return { ...prev, specs: nextSpecs }
    })
  }

  const content = (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-[#E5E7EB]">
        <h2 className="text-sm font-bold uppercase tracking-wider text-[#101828]">
          Filters
        </h2>
        <button
          type="button"
          onClick={onClearAll}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:text-[#1D4ED8]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset All
        </button>
      </div>

      {/* Category Filter (only on general Shop page) */}
      {!categorySlug && availableCategories.length > 0 && (
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#101828] mb-3">
            Category
          </h3>
          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
            {availableCategories.map((cat) => {
              const checked = (filters.categories || []).includes(cat.slug)
              return (
                <label
                  key={cat.slug}
                  className="flex items-center gap-2.5 cursor-pointer text-sm text-[#101828] hover:text-[#2563EB]"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleArrayValue('categories', cat.slug)}
                    className="h-4 w-4 rounded border-[#D0D5DD] text-[#2563EB] focus:ring-[#2563EB]"
                  />
                  <span className="flex-1 truncate">{cat.shortName || cat.name}</span>
                </label>
              )
            })}
          </div>
        </div>
      )}

      {/* Brand Filter */}
      {availableBrands.length > 0 && (
        <div className="pt-4 border-t border-[#E5E7EB]">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#101828] mb-3">
            Brand
          </h3>
          <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
            {availableBrands.map((brand) => {
              const checked = (filters.brands || []).includes(brand)
              return (
                <label
                  key={brand}
                  className="flex items-center gap-2.5 cursor-pointer text-sm text-[#101828] hover:text-[#2563EB]"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleArrayValue('brands', brand)}
                    className="h-4 w-4 rounded border-[#D0D5DD] text-[#2563EB] focus:ring-[#2563EB]"
                  />
                  <span>{brand}</span>
                </label>
              )
            })}
          </div>
        </div>
      )}

      {/* Price Range */}
      <div className="pt-4 border-t border-[#E5E7EB]">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#101828] mb-3">
          Price Range
        </h3>
        <div className="space-y-2">
          {PRICE_RANGES.map((range) => {
            const active =
              filters.minPrice === range.min && filters.maxPrice === range.max
            return (
              <label
                key={range.label}
                className="flex items-center gap-2.5 cursor-pointer text-sm text-[#101828] hover:text-[#2563EB]"
              >
                <input
                  type="radio"
                  name="price-range"
                  checked={active}
                  onChange={() =>
                    setFilters((prev) => ({
                      ...prev,
                      minPrice: range.min,
                      maxPrice: range.max,
                    }))
                  }
                  className="h-4 w-4 border-[#D0D5DD] text-[#2563EB] focus:ring-[#2563EB]"
                />
                <span>{range.label}</span>
              </label>
            )
          })}
        </div>
        <div className="mt-3 flex items-center justify-between text-[11px] text-[#667085]">
          <span>{formatCurrency(filters.minPrice)}</span>
          <span>–</span>
          <span>{filters.maxPrice >= 500000 ? '₹5,00,000+' : formatCurrency(filters.maxPrice)}</span>
        </div>
      </div>

      {/* Category-specific Spec Filters */}
      {specGroups.map((group) => (
        <div key={group.key} className="pt-4 border-t border-[#E5E7EB]">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#101828] mb-3">
            {group.label}
          </h3>
          <div className="space-y-2">
            {group.values.map((val) => {
              const checked = (filters.specs?.[group.key] || []).includes(val)
              return (
                <label
                  key={val}
                  className="flex items-center gap-2.5 cursor-pointer text-sm text-[#101828] hover:text-[#2563EB]"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleSpecFilter(group.key, val)}
                    className="h-4 w-4 rounded border-[#D0D5DD] text-[#2563EB] focus:ring-[#2563EB]"
                  />
                  <span>{val}</span>
                </label>
              )
            })}
          </div>
        </div>
      ))}

      {/* Customer Rating */}
      <div className="pt-4 border-t border-[#E5E7EB]">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#101828] mb-3">
          Minimum Rating
        </h3>
        <div className="space-y-2">
          {[0, 4.5, 4.0].map((minR) => (
            <label
              key={minR}
              className="flex items-center gap-2.5 cursor-pointer text-sm text-[#101828]"
            >
              <input
                type="radio"
                name="rating-filter"
                checked={filters.minRating === minR}
                onChange={() => setFilters((prev) => ({ ...prev, minRating: minR }))}
                className="h-4 w-4 border-[#D0D5DD] text-[#2563EB] focus:ring-[#2563EB]"
              />
              <span>{minR === 0 ? 'All Ratings' : `${minR}★ & above`}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Discount & Availability */}
      <div className="pt-4 border-t border-[#E5E7EB] space-y-2.5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#101828] mb-2">
          Deals & Availability
        </h3>
        <label className="flex items-center gap-2.5 cursor-pointer text-sm text-[#101828]">
          <input
            type="checkbox"
            checked={filters.inStockOnly}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, inStockOnly: e.target.checked }))
            }
            className="h-4 w-4 rounded border-[#D0D5DD] text-[#2563EB] focus:ring-[#2563EB]"
          />
          <span>In Stock Only</span>
        </label>
        <label className="flex items-center gap-2.5 cursor-pointer text-sm text-[#101828]">
          <input
            type="checkbox"
            checked={filters.minDiscount >= 15}
            onChange={(e) =>
              setFilters((prev) => ({
                ...prev,
                minDiscount: e.target.checked ? 15 : 0,
              }))
            }
            className="h-4 w-4 rounded border-[#D0D5DD] text-[#2563EB] focus:ring-[#2563EB]"
          />
          <span>15%+ Off Deals</span>
        </label>
      </div>
    </div>
  )

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0">
        <div className="sticky top-32 rounded-xl border border-[#E5E7EB] bg-white p-5">
          {content}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#101828]/50 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 w-80 max-w-[85vw] bg-white h-full overflow-y-auto p-5 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <span className="text-base font-bold text-[#101828]">Filter Products</span>
              <button
                type="button"
                onClick={onCloseMobile}
                className="rounded-lg p-1.5 text-[#667085] hover:bg-[#F5F7FA]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {content}
            <div className="mt-6 pt-4 border-t border-[#E5E7EB]">
              <button
                type="button"
                onClick={onCloseMobile}
                className="w-full rounded-xl bg-[#2563EB] py-2.5 text-sm font-semibold text-white"
              >
                Show Results
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
