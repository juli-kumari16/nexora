import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import ProductCard from '../products/ProductCard'

const AUTO_ADVANCE_MS = 3000
const MANUAL_PAUSE_MS = 4500

function getMeasurements(el, count) {
  if (!el || count < 2) return { stepWidth: 0, loopWidth: 0 }
  const first = el.children[0]
  const second = el.children[1]
  const secondSetStart = el.children[count]
  const stepWidth =
    first && second ? second.offsetLeft - first.offsetLeft : el.clientWidth
  const loopWidth =
    first && secondSetStart
      ? secondSetStart.offsetLeft - first.offsetLeft
      : stepWidth * count
  return { stepWidth, loopWidth }
}

export default function TrendingCarousel({ products = [] }) {
  const trackRef = useRef(null)
  const isHoveredRef = useRef(false)
  const pauseUntilRef = useRef(0)
  const rafJumpRef = useRef(null)
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  })

  // Duplicate list once with unique keys for seamless looping
  const loopedItems = useMemo(() => {
    if (!products.length) return []
    return [0, 1].flatMap((copyIndex) =>
      products.map((product) => ({
        product,
        uniqueKey: `${product.id}-copy-${copyIndex}`,
      }))
    )
  }, [products])

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const handleChange = (e) => setPrefersReducedMotion(e.matches)
    mediaQuery.addEventListener('change', handleChange)
    return () => mediaQuery.removeEventListener('change', handleChange)
  }, [])

  useEffect(() => {
    return () => {
      if (rafJumpRef.current) cancelAnimationFrame(rafJumpRef.current)
    }
  }, [])

  const slideByOne = useCallback(
    (direction) => {
      const el = trackRef.current
      if (!el || products.length <= 1) return

      const { stepWidth, loopWidth } = getMeasurements(el, products.length)
      if (!stepWidth || !loopWidth) return

      const behavior = prefersReducedMotion ? 'auto' : 'smooth'

      if (direction > 0 && el.scrollLeft >= loopWidth - 4) {
        // Instantly wrap to equivalent card in first set, then smoothly glide forward
        el.scrollLeft -= loopWidth
        rafJumpRef.current = requestAnimationFrame(() => {
          el.scrollBy({ left: stepWidth, behavior })
        })
        return
      }

      if (direction < 0 && el.scrollLeft <= 4) {
        // Instantly wrap to equivalent card in second set, then smoothly glide backward
        el.scrollLeft += loopWidth
        rafJumpRef.current = requestAnimationFrame(() => {
          el.scrollBy({ left: -stepWidth, behavior })
        })
        return
      }

      el.scrollBy({ left: direction * stepWidth, behavior })
    },
    [products.length, prefersReducedMotion]
  )

  useEffect(() => {
    if (products.length <= 1 || prefersReducedMotion) return

    const timer = setInterval(() => {
      if (isHoveredRef.current || performance.now() < pauseUntilRef.current) {
        return
      }
      slideByOne(1)
    }, AUTO_ADVANCE_MS)

    return () => clearInterval(timer)
  }, [products.length, prefersReducedMotion, slideByOne])

  const markManualInteraction = () => {
    pauseUntilRef.current = performance.now() + MANUAL_PAUSE_MS
  }

  const handleManualArrow = (direction) => {
    markManualInteraction()
    slideByOne(direction)
  }

  const handleTrackScroll = () => {
    const el = trackRef.current
    if (!el || products.length <= 1) return
    const { loopWidth } = getMeasurements(el, products.length)
    if (loopWidth > 0 && el.scrollLeft >= loopWidth + 4) {
      el.scrollLeft -= loopWidth
    }
  }

  if (products.length === 0) return null

  return (
    <div
      className="relative"
      onMouseEnter={() => {
        isHoveredRef.current = true
      }}
      onMouseLeave={() => {
        isHoveredRef.current = false
      }}
    >
      {/* Left Navigation Arrow */}
      <button
        type="button"
        onClick={() => handleManualArrow(-1)}
        aria-label="Previous trending products"
        className="flex absolute left-1 sm:-left-4 lg:-left-5 top-1/2 -translate-y-1/2 z-20 h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-[#101828] shadow-lg shadow-slate-900/10 hover:border-[#2563EB]/40 hover:text-[#2563EB] hover:scale-105 active:scale-95 transition-all"
      >
        <ChevronLeft className="h-5 w-5" />
      </button>

      {/* Scrollable Single-Row Track: exact whole-card widths prevent left/right clipping */}
      <div
        ref={trackRef}
        onScroll={handleTrackScroll}
        onTouchStart={markManualInteraction}
        onWheel={markManualInteraction}
        className="no-scrollbar flex flex-nowrap items-stretch gap-4 overflow-x-auto snap-x snap-mandatory py-1"
      >
        {loopedItems.map(({ product, uniqueKey }) => (
          <div
            key={uniqueKey}
            className="snap-start flex shrink-0 w-full sm:w-[calc((100%-16px)/2)] lg:w-[calc((100%-32px)/3)] xl:w-[calc((100%-48px)/4)] [&>article]:w-full [&>article]:h-full"
          >
            <ProductCard product={product} />
          </div>
        ))}
      </div>

      {/* Right Navigation Arrow */}
      <button
        type="button"
        onClick={() => handleManualArrow(1)}
        aria-label="Next trending products"
        className="flex absolute right-1 sm:-right-4 lg:-right-5 top-1/2 -translate-y-1/2 z-20 h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-[#101828] shadow-lg shadow-slate-900/10 hover:border-[#2563EB]/40 hover:text-[#2563EB] hover:scale-105 active:scale-95 transition-all"
      >
        <ChevronRight className="h-5 w-5" />
      </button>
    </div>
  )
}
