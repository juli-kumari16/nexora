import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react'
import { useProducts } from '../../context/ProductContext'

export default function HeroSlider() {
  const { banners } = useProducts()
  const slides = banners?.heroSlides || []
  const [activeIndex, setActiveIndex] = useState(0)
  const [paused, setPaused] = useState(false)

  const total = slides.length
  const safeIndex = total > 0 ? activeIndex % total : 0

  useEffect(() => {
    if (paused || total <= 1) return
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % total)
    }, 5500)
    return () => clearInterval(timer)
  }, [paused, total])

  const goPrev = () => setActiveIndex((prev) => (prev - 1 + total) % total)
  const goNext = () => setActiveIndex((prev) => (prev + 1) % total)

  if (total === 0) return null

  return (
    <section
      aria-label="Featured Promotions"
      className="relative w-full overflow-hidden bg-[#F5F7FA] border-b border-[#E5E7EB]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Slides track */}
      <div
        className="flex w-full transition-transform duration-500 ease-out"
        style={{ transform: `translateX(-${safeIndex * 100}%)` }}
      >
        {slides.map((slide, idx) => (
          <div
            key={slide.id || idx}
            className="relative w-full shrink-0 overflow-hidden bg-[#F1F4F8] min-h-[540px] sm:min-h-[560px] md:min-h-[600px] lg:min-h-[650px] xl:min-h-[690px] flex items-start sm:items-center"
          >
            {/* Background image: full-height uncropped framing on right */}
            <img
              src={slide.image}
              alt={slide.headline}
              className="absolute inset-0 h-full w-full object-contain object-bottom sm:object-right"
            />
            {/* Clean readable gradient scrim */}
            <div className="absolute inset-0 bg-gradient-to-b from-[#F1F4F8] via-[#F1F4F8]/92 via-48% to-transparent sm:bg-gradient-to-r sm:from-[#F1F4F8] sm:via-[#F1F4F8]/88 sm:via-38% sm:to-transparent" />

            {/* Aligned Text Content Container */}
            <div className="relative z-10 mx-auto w-full max-w-7xl px-6 pt-10 pb-64 sm:px-16 sm:py-16">
              <div className="max-w-xl">
                {slide.eyebrow && (
                  <span className="inline-flex items-center gap-2 rounded-full border border-[#2563EB]/20 bg-white/90 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#2563EB] mb-4">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#2563EB]" />
                    {slide.eyebrow}
                  </span>
                )}

                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#101828] leading-[1.12] mb-4">
                  {slide.headline}
                </h1>

                <p className="text-sm sm:text-base lg:text-lg text-[#667085] leading-relaxed mb-7 max-w-md">
                  {slide.description}
                </p>

                <div className="flex flex-wrap items-center gap-3">
                  <Link
                    to={slide.ctaLink || '/shop'}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#1D4ED8] transition-all active:scale-[0.99]"
                  >
                    <span>{slide.ctaText || 'Explore Collection'}</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    to="/shop?deals=true"
                    className="inline-flex items-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-5 py-3 text-sm font-semibold text-[#101828] hover:border-[#101828]/30 hover:bg-[#F5F7FA] transition-all"
                  >
                    View Deals
                  </Link>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Prev / Next Controls */}
      {total > 1 && (
        <>
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous slide"
            className="hidden sm:flex absolute left-4 lg:left-6 top-1/2 -translate-y-1/2 z-20 h-10 w-10 items-center justify-center rounded-full border border-[#E5E7EB] bg-white/90 text-[#101828] shadow-sm hover:bg-white hover:border-[#2563EB]/40 transition-all"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Next slide"
            className="hidden sm:flex absolute right-4 lg:right-6 top-1/2 -translate-y-1/2 z-20 h-10 w-10 items-center justify-center rounded-full border border-[#E5E7EB] bg-white/90 text-[#101828] shadow-sm hover:bg-white hover:border-[#2563EB]/40 transition-all"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </>
      )}

      {/* Pagination Dots */}
      {total > 1 && (
        <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 rounded-full bg-white/90 border border-[#E5E7EB] px-3 py-1.5 shadow-sm">
          {slides.map((slide, idx) => (
            <button
              key={slide.id || idx}
              type="button"
              onClick={() => setActiveIndex(idx)}
              aria-label={`Go to slide ${idx + 1}`}
              className={`h-2 rounded-full transition-all ${
                idx === safeIndex
                  ? 'w-6 bg-[#2563EB]'
                  : 'w-2 bg-[#D0D5DD] hover:bg-[#98A2B3]'
              }`}
            />
          ))}
        </div>
      )}
    </section>
  )
}
