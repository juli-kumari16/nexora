import { Link } from 'react-router-dom'
import { Heart, ShoppingCart, GitCompareArrows } from 'lucide-react'
import ProductImage from '../common/ProductImage'
import RatingStars from '../common/RatingStars'
import { useCart } from '../../context/CartContext'
import { useWishlist } from '../../context/WishlistContext'
import { useCompare } from '../../context/CompareContext'
import { formatCurrency } from '../../utils/formatters'

export default function ProductCard({ product, forceNewBadge = false }) {
  const { addToCart } = useCart()
  const { isInWishlist, toggleWishlist } = useWishlist()
  const { isInCompare, toggleCompare } = useCompare()

  const wishlisted = isInWishlist(product.id)
  const compared = isInCompare(product.id)
  const isOutOfStock = product.stock <= 0

  const badgeLabel = forceNewBadge ? 'NEW' : product.badge

  return (
    <article className="group relative flex flex-col rounded-xl border border-[#E5E7EB] bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-[#D0D5DD] hover:shadow-lg hover:shadow-slate-900/[0.04]">
      {/* Image Area */}
      <div className="relative p-3 sm:p-4">
        <Link
          to={`/product/${product.id}`}
          className="block aspect-square w-full overflow-hidden rounded-lg bg-[#F5F7FA]"
        >
          <ProductImage
            src={product.images?.[0]}
            alt={product.name}
            category={product.category}
            className="h-full w-full p-4"
            imgClassName="group-hover:scale-105"
          />
        </Link>

        {/* Top-left badges */}
        <div className="absolute top-5 left-5 flex flex-col gap-1.5 pointer-events-none">
          {product.discount > 0 && (
            <span className="inline-flex items-center rounded-md bg-[#EF4444] px-2 py-0.5 text-[11px] font-semibold tracking-tight text-white">
              -{product.discount}%
            </span>
          )}
          {(forceNewBadge || product.newArrival || badgeLabel) && (
            <span
              className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold tracking-tight ${
                forceNewBadge || badgeLabel === 'New' || badgeLabel === 'NEW'
                  ? 'bg-[#2563EB] text-white'
                  : 'bg-[#101828]/90 text-white'
              }`}
            >
              {badgeLabel || 'NEW'}
            </span>
          )}
        </div>

        {/* Top-right action icons */}
        <div className="absolute top-5 right-5 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => toggleWishlist(product.id, product.name)}
            aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
            className={`flex h-8 w-8 items-center justify-center rounded-full border transition-all ${
              wishlisted
                ? 'border-[#EF4444]/30 bg-red-50 text-[#EF4444]'
                : 'border-[#E5E7EB] bg-white/95 text-[#667085] hover:border-[#101828]/20 hover:text-[#101828]'
            }`}
          >
            <Heart className={`h-4 w-4 ${wishlisted ? 'fill-[#EF4444]' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => toggleCompare(product.id, product.name)}
            title={compared ? 'Remove from compare' : 'Compare product'}
            aria-label={compared ? `Remove ${product.name} from compare` : `Compare ${product.name}`}
            className={`flex h-8 w-8 items-center justify-center rounded-full border transition-all ${
              compared
                ? 'border-[#2563EB] bg-[#2563EB] text-white'
                : 'border-[#E5E7EB] bg-white/95 text-[#667085] hover:border-[#2563EB]/40 hover:text-[#2563EB]'
            }`}
          >
            <GitCompareArrows className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col px-3.5 pb-4 pt-1 sm:px-4">
        <div className="mb-1 flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#2563EB]">
            {product.brand}
          </span>
          {product.stock > 0 && product.stock <= 6 && (
            <span className="text-[11px] font-medium text-amber-600">
              Only {product.stock} left
            </span>
          )}
        </div>

        <Link
          to={`/product/${product.id}`}
          className="mb-2 text-sm sm:text-[15px] font-semibold leading-snug text-[#101828] line-clamp-2 hover:text-[#2563EB] transition-colors"
        >
          {product.name}
        </Link>

        <div className="mb-3">
          <RatingStars rating={product.rating} reviewCount={product.reviewCount} />
        </div>

        {/* Price + Action */}
        <div className="mt-auto pt-3 border-t border-[#E5E7EB] flex flex-col gap-2.5">
          <div className="flex items-baseline gap-2 flex-wrap">
            <span className="text-base sm:text-lg font-bold text-[#101828]">
              {formatCurrency(product.price)}
            </span>
            {product.originalPrice > product.price && (
              <span className="text-xs text-[#667085] line-through">
                {formatCurrency(product.originalPrice)}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={isOutOfStock}
            onClick={() => addToCart(product)}
            className={`inline-flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs sm:text-sm font-semibold transition-all ${
              isOutOfStock
                ? 'cursor-not-allowed bg-[#F5F7FA] text-[#667085] border border-[#E5E7EB]'
                : 'bg-[#101828] text-white hover:bg-[#2563EB] active:scale-[0.99]'
            }`}
          >
            <ShoppingCart className="h-4 w-4" />
            <span>{isOutOfStock ? 'Out of Stock' : 'Add to Cart'}</span>
          </button>
        </div>
      </div>
    </article>
  )
}
