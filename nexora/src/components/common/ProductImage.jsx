import { useState } from 'react'
import {
  Smartphone,
  Laptop,
  Tablet,
  Headphones,
  Watch,
  Gamepad2,
  Cpu,
  Home,
} from 'lucide-react'

const CATEGORY_ICON_MAP = {
  smartphones: Smartphone,
  laptops: Laptop,
  tablets: Tablet,
  audio: Headphones,
  headphones: Headphones,
  'smart-watches': Watch,
  wearables: Watch,
  gaming: Gamepad2,
  accessories: Cpu,
  'smart-home': Home,
}

export default function ProductImage({
  src,
  alt,
  category = 'accessories',
  className = '',
  imgClassName = '',
}) {
  const [failedSrc, setFailedSrc] = useState(null)
  const failed = Boolean(src && failedSrc === src)
  const Icon = CATEGORY_ICON_MAP[category] || Cpu

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#F5F7FA] text-[#667085] ${className}`}
      >
        <Icon className="h-12 w-12 text-[#2563EB]/70 mb-2" strokeWidth={1.5} />
        <span className="text-xs font-medium text-[#667085] px-3 text-center line-clamp-1">
          {alt || 'NEXORA Tech'}
        </span>
      </div>
    )
  }

  return (
    <div className={`overflow-hidden bg-[#F5F7FA] ${className}`}>
      <img
        src={src}
        alt={alt}
        loading="lazy"
        onError={() => setFailedSrc(src)}
        className={`h-full w-full object-contain transition-transform duration-300 ${imgClassName}`}
      />
    </div>
  )
}
