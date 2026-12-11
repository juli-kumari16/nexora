import { Star } from 'lucide-react'

export default function RatingStars({ rating = 4.5, reviewCount, size = 'sm' }) {
  const fullStars = Math.floor(rating)
  const hasHalf = rating - fullStars >= 0.4
  const iconSize = size === 'md' ? 'h-4 w-4' : 'h-3.5 w-3.5'

  return (
    <div className="inline-flex items-center gap-1.5">
      <div className="flex items-center gap-0.5" aria-label={`Rated ${rating} out of 5`}>
        {[1, 2, 3, 4, 5].map((star) => {
          const filled = star <= fullStars || (star === fullStars + 1 && hasHalf)
          return (
            <Star
              key={star}
              className={`${iconSize} ${
                filled
                  ? 'fill-amber-400 text-amber-400'
                  : 'fill-[#E5E7EB] text-[#E5E7EB]'
              }`}
            />
          )
        })}
      </div>
      <span className="text-xs font-semibold text-[#101828]">{rating.toFixed(1)}</span>
      {typeof reviewCount === 'number' && (
        <span className="text-xs text-[#667085]">({reviewCount})</span>
      )}
    </div>
  )
}
