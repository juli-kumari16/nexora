import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Star, CheckCircle2, ChevronLeft, ChevronRight } from 'lucide-react'
import { useProducts } from '../../context/ProductContext'

const AUTO_SLIDE_MS = 3000

function getVisibleCardsCount() {
  if (typeof window === 'undefined') return 4
  if (window.innerWidth < 640) return 1
  if (window.innerWidth < 1024) return 2
  return 4
}

export default function CustomerReviews() {
  const { reviews } = useProducts()
  const baseReviews = useMemo(() => reviews.slice(0, 6), [reviews])
  const count = baseReviews.length

  const [visibleCount, setVisibleCount] = useState(getVisibleCardsCount)
  // Render 3 copies so index can smoothly slide forward or backward from the middle copy
  const [index, setIndex] = useState(() => (count > 1 ? count : 0))
  const [transitionEnabled, setTransitionEnabled] = useState(true)
  const [isHovered, setIsHovered] = useState(false)
  const [timerVersion, setTimerVersion] = useState(0)
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  })

  const touchStartXRef = useRef(null)
  const isAnimatingRef = useRef(false)
  const unlockTimerRef = useRef(null)

  // Responsive visible cards count (1 mobile, 2 tablet, 3 desktop)
  useEffect(() => {
    const handleResize = () => {
      setVisibleCount(getVisibleCardsCount())
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  // Respect prefers-reduced-motion
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = (e) => setPrefersReducedMotion(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  // Re-enable CSS transition in the frame after a silent loop reset
  useEffect(() => {
    if (transitionEnabled) return
    const rafId = requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setTransitionEnabled(true)
        isAnimatingRef.current = false
      })
    })
    return () => cancelAnimationFrame(rafId)
  }, [transitionEnabled])

  useEffect(() => {
    return () => {
      if (unlockTimerRef.current) clearTimeout(unlockTimerRef.current)
    }
  }, [])

  const slideStep = useCallback(
    (delta) => {
      if (count <= 1) return
      if (prefersReducedMotion) {
        setTransitionEnabled(false)
        setIndex((prev) => {
          const baseOffset = ((prev - count + delta) % count + count) % count
          return count + baseOffset
        })
        return
      }
      if (isAnimatingRef.current) return
      isAnimatingRef.current = true
      if (unlockTimerRef.current) clearTimeout(unlockTimerRef.current)
      unlockTimerRef.current = setTimeout(() => {
        isAnimatingRef.current = false
      }, 560)
      setTransitionEnabled(true)
      setIndex((prev) => {
        const next = prev + delta
        if (next >= count * 2 + 1) return count * 2
        if (next <= -1) return 0
        return next
      })
    },
    [count, prefersReducedMotion]
  )

  const handleTransitionEnd = (e) => {
    if (e.target !== e.currentTarget) return
    isAnimatingRef.current = false
    if (unlockTimerRef.current) clearTimeout(unlockTimerRef.current)
    if (count <= 1) return
    if (index >= count * 2) {
      setTransitionEnabled(false)
      setIndex(index - count)
    } else if (index <= 0) {
      setTransitionEnabled(false)
      setIndex(index + count)
    }
  }

  // Single managed 3-second interval; pauses on hover and restarts after manual nav
  useEffect(() => {
    if (count <= 1 || isHovered || prefersReducedMotion) return
    const intervalId = setInterval(() => {
      slideStep(1)
    }, AUTO_SLIDE_MS)
    return () => clearInterval(intervalId)
  }, [count, isHovered, prefersReducedMotion, timerVersion, slideStep])

  const handleManualNav = (delta) => {
    slideStep(delta)
    setTimerVersion((v) => v + 1)
  }

  const handleTouchStart = (e) => {
    touchStartXRef.current = e.touches?.[0]?.clientX ?? null
  }

  const handleTouchEnd = (e) => {
    if (touchStartXRef.current === null) return
    const endX = e.changedTouches?.[0]?.clientX ?? touchStartXRef.current
    const diff = endX - touchStartXRef.current
    touchStartXRef.current = null
    if (Math.abs(diff) > 40) {
      handleManualNav(diff < 0 ? 1 : -1)
    }
  }

  const loopedReviews = useMemo(() => {
    if (count === 0) return []
    if (count === 1) {
      return [{ review: baseReviews[0], uniqueKey: `${baseReviews[0].id}-single` }]
    }
    return [0, 1, 2].flatMap((copyIdx) =>
      baseReviews.map((review) => ({
        review,
        uniqueKey: `${review.id}-copy-${copyIdx}`,
      }))
    )
  }, [baseReviews, count])

  const totalCards = loopedReviews.length

  if (count === 0) return null

  return (
    <section className="py-12 sm:py-16 bg-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#2563EB] mb-1.5">
              Verified Buyers
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#101828]">
              Trusted by Tech Enthusiasts
            </h2>
          </div>
          <p className="text-sm text-[#667085]">
            4.8 / 5 average rating across 4,200+ delivered orders
          </p>
        </div>

        <div
          className="relative"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        >
          {/* Left Arrow */}
          {count > 1 && (
            <button
              type="button"
              onClick={() => handleManualNav(-1)}
              aria-label="Previous testimonial"
              className="flex absolute left-1 sm:-left-4 lg:-left-5 top-1/2 -translate-y-1/2 z-20 h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-[#101828] shadow-md shadow-slate-900/10 hover:border-[#2563EB]/40 hover:text-[#2563EB] hover:scale-105 active:scale-95 transition-all"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
          )}

          {/* Carousel Viewport */}
          <div
            className="overflow-hidden -mx-2 sm:-mx-2.5 py-1"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            <div
              onTransitionEnd={handleTransitionEnd}
              className={`flex items-stretch ${
                transitionEnabled && !prefersReducedMotion
                  ? 'transition-transform duration-500 ease-out'
                  : 'transition-none'
              }`}
              style={{
                width: `${(totalCards / visibleCount) * 100}%`,
                transform: `translate3d(-${(index * 100) / totalCards}%, 0, 0)`,
              }}
            >
              {loopedReviews.map(({ review, uniqueKey }) => (
                <div
                  key={uniqueKey}
                  style={{ width: `${100 / totalCards}%` }}
                  className="shrink-0 px-2 sm:px-2.5 flex"
                >
                  <article className="flex w-full flex-col rounded-xl border border-[#E5E7EB] bg-white p-5 hover:border-[#D0D5DD] hover:shadow-sm transition-all">
                    <div className="flex items-center gap-0.5 mb-3">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`h-4 w-4 ${
                            star <= review.rating
                              ? 'fill-amber-400 text-amber-400'
                              : 'fill-[#E5E7EB] text-[#E5E7EB]'
                          }`}
                        />
                      ))}
                    </div>

                    <p className="text-sm text-[#101828] leading-relaxed flex-1 mb-4">
                      &ldquo;{review.comment}&rdquo;
                    </p>

                    <div className="pt-3 border-t border-[#E5E7EB]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-[#101828]">
                          {review.customerName}
                        </span>
                        {review.verified && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#16A34A]">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Verified
                          </span>
                        )}
                      </div>
                      {review.role && (
                        <p className="text-xs text-[#667085] mt-0.5">{review.role}</p>
                      )}
                      {review.productId && (
                        <Link
                          to={`/product/${review.productId}`}
                          className="mt-2 inline-block text-xs font-semibold text-[#2563EB] hover:underline"
                        >
                          Purchased: {review.productName}
                        </Link>
                      )}
                    </div>
                  </article>
                </div>
              ))}
            </div>
          </div>

          {/* Right Arrow */}
          {count > 1 && (
            <button
              type="button"
              onClick={() => handleManualNav(1)}
              aria-label="Next testimonial"
              className="flex absolute right-1 sm:-right-4 lg:-right-5 top-1/2 -translate-y-1/2 z-20 h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-[#101828] shadow-md shadow-slate-900/10 hover:border-[#2563EB]/40 hover:text-[#2563EB] hover:scale-105 active:scale-95 transition-all"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          )}
        </div>
      </div>
    </section>
  )
}
