import { Link, useLocation } from 'react-router-dom'
import { GitCompareArrows, X } from 'lucide-react'
import { useCompare } from '../../context/CompareContext'
import { useProducts } from '../../context/ProductContext'

export default function CompareBar() {
  const { compareIds, removeFromCompare, clearCompare } = useCompare()
  const { products } = useProducts()
  const location = useLocation()

  if (
    compareIds.length === 0 ||
    location.pathname.startsWith('/compare') ||
    location.pathname.startsWith('/admin')
  ) {
    return null
  }

  const comparedProducts = compareIds
    .map((id) => products.find((p) => p.id === id))
    .filter(Boolean)

  if (comparedProducts.length === 0) return null

  return (
    <div className="fixed bottom-4 left-1/2 z-40 w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 rounded-xl border border-[#E5E7EB] bg-white/95 backdrop-blur-sm px-4 py-3 shadow-xl shadow-slate-900/10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 flex-wrap">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#101828]">
            <GitCompareArrows className="h-4 w-4 text-[#2563EB]" />
            Compare ({comparedProducts.length}/3)
          </span>
          <div className="flex items-center gap-2 flex-wrap">
            {comparedProducts.map((item) => (
              <span
                key={item.id}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-[#F5F7FA] px-2.5 py-1 text-xs font-medium text-[#101828]"
              >
                <span className="max-w-[110px] truncate">{item.name}</span>
                <button
                  type="button"
                  onClick={() => removeFromCompare(item.id)}
                  aria-label={`Remove ${item.name} from comparison`}
                  className="text-[#667085] hover:text-[#EF4444]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </span>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 ml-auto">
          <button
            type="button"
            onClick={clearCompare}
            className="text-xs font-medium text-[#667085] hover:text-[#101828] px-2 py-1"
          >
            Clear
          </button>
          <Link
            to="/compare"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8] transition-colors"
          >
            Compare Now
          </Link>
        </div>
      </div>
    </div>
  )
}
