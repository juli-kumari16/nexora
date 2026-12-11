import { useState } from 'react'
import { X, Truck } from 'lucide-react'
import { useProducts } from '../../context/ProductContext'

export default function AnnouncementBar() {
  const { banners } = useProducts()
  const [dismissed, setDismissed] = useState(false)

  if (dismissed || !banners?.announcement) return null

  return (
    <div className="bg-[#101828] text-white text-xs sm:text-[13px] font-medium">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-9 flex items-center justify-between gap-4">
        <div className="hidden sm:flex items-center gap-1.5 text-slate-400">
          <span className="h-1.5 w-1.5 rounded-full bg-[#2563EB]" />
          <span>Official Electronics Store</span>
        </div>

        <p className="flex-1 text-center truncate flex items-center justify-center gap-2">
          <Truck className="h-3.5 w-3.5 text-[#60A5FA] shrink-0 hidden xs:inline" />
          <span>{banners.announcement}</span>
        </p>

        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Close announcement"
          className="rounded p-0.5 text-slate-400 hover:text-white transition-colors"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  )
}
