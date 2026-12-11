import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'

export default function Breadcrumbs({ items = [] }) {
  return (
    <nav aria-label="Breadcrumb" className="flex items-center flex-wrap gap-1.5 text-xs sm:text-sm text-[#667085]">
      <Link to="/" className="hover:text-[#2563EB] transition-colors font-medium">
        Home
      </Link>
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1
        return (
          <span key={`${item.label}-${idx}`} className="inline-flex items-center gap-1.5">
            <ChevronRight className="h-3.5 w-3.5 text-[#98A2B3]" />
            {isLast || !item.to ? (
              <span className="font-medium text-[#101828] truncate max-w-[220px] sm:max-w-none">
                {item.label}
              </span>
            ) : (
              <Link to={item.to} className="hover:text-[#2563EB] transition-colors font-medium">
                {item.label}
              </Link>
            )}
          </span>
        )
      })}
    </nav>
  )
}
