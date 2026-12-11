import { Link } from 'react-router-dom'
import { Heart, ShoppingCart, Trash2, ArrowRight } from 'lucide-react'
import { useWishlist } from '../context/WishlistContext'
import { useProducts } from '../context/ProductContext'
import { useCart } from '../context/CartContext'
import Breadcrumbs from '../components/common/Breadcrumbs'
import ProductImage from '../components/common/ProductImage'
import RatingStars from '../components/common/RatingStars'
import { formatCurrency } from '../utils/formatters'

export default function Wishlist() {
  const { wishlistIds, removeFromWishlist, clearWishlist } = useWishlist()
  const { products } = useProducts()
  const { addToCart } = useCart()

  const wishlistProducts = wishlistIds
    .map((id) => products.find((p) => p.id === id))
    .filter(Boolean)

  const handleMoveToCart = (product) => {
    addToCart(product)
    removeFromWishlist(product.id)
  }

  return (
    <div className="bg-[#F5F7FA] min-h-screen py-8 sm:py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs items={[{ label: 'Wishlist' }]} />

        <div className="mt-4 mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#101828]">
              My Wishlist
            </h1>
            <p className="mt-1 text-sm text-[#667085]">
              {wishlistProducts.length} {wishlistProducts.length === 1 ? 'item' : 'items'} saved for later
            </p>
          </div>
          {wishlistProducts.length > 0 && (
            <button
              type="button"
              onClick={clearWishlist}
              className="inline-flex items-center gap-1.5 self-start rounded-xl border border-[#E5E7EB] bg-white px-4 py-2 text-xs font-semibold text-[#667085] hover:text-[#EF4444]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear Wishlist
            </button>
          )}
        </div>

        {wishlistProducts.length === 0 ? (
          <div className="rounded-2xl border border-[#E5E7EB] bg-white py-16 px-6 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-[#EF4444]">
              <Heart className="h-7 w-7" />
            </div>
            <h2 className="text-xl font-bold text-[#101828]">Your wishlist is empty</h2>
            <p className="mt-1.5 text-sm text-[#667085] max-w-md mx-auto">
              Save smartphones, laptops, or audio gear you love to easily compare prices or move them to your cart later.
            </p>
            <Link
              to="/shop"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
            >
              Explore Products
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {wishlistProducts.map((product) => (
              <div
                key={product.id}
                className="flex flex-col rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-xs"
              >
                <div className="relative mb-3">
                  <Link
                    to={`/product/${product.id}`}
                    className="block aspect-square rounded-lg bg-[#F5F7FA] p-4"
                  >
                    <ProductImage
                      src={product.images?.[0]}
                      alt={product.name}
                      category={product.category}
                      className="h-full w-full"
                    />
                  </Link>
                  <button
                    type="button"
                    onClick={() => removeFromWishlist(product.id)}
                    aria-label={`Remove ${product.name}`}
                    className="absolute top-2 right-2 rounded-full border border-[#E5E7EB] bg-white p-1.5 text-[#667085] hover:text-[#EF4444]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <span className="text-[11px] font-bold uppercase tracking-wider text-[#2563EB]">
                  {product.brand}
                </span>
                <Link
                  to={`/product/${product.id}`}
                  className="mt-1 text-sm font-bold text-[#101828] hover:text-[#2563EB] line-clamp-2"
                >
                  {product.name}
                </Link>
                <div className="mt-2">
                  <RatingStars rating={product.rating} reviewCount={product.reviewCount} />
                </div>

                <div className="mt-auto pt-4">
                  <div className="flex items-baseline gap-2 mb-3">
                    <span className="text-lg font-extrabold text-[#101828]">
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
                    disabled={product.stock <= 0}
                    onClick={() => handleMoveToCart(product)}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50"
                  >
                    <ShoppingCart className="h-4 w-4" />
                    {product.stock <= 0 ? 'Out of Stock' : 'Move to Cart'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
