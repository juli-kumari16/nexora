import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  Heart,
  ShoppingCart,
  Zap,
  GitCompareArrows,
  Check,
  ShieldCheck,
  Truck,
  RotateCcw,
  ZoomIn,
  X,
  Star,
  Plus,
  Minus,
} from 'lucide-react'
import { useProducts } from '../context/ProductContext'
import { useCart } from '../context/CartContext'
import { useWishlist } from '../context/WishlistContext'
import { useCompare } from '../context/CompareContext'
import Breadcrumbs from '../components/common/Breadcrumbs'
import ProductImage from '../components/common/ProductImage'
import RatingStars from '../components/common/RatingStars'
import ProductCard from '../components/products/ProductCard'
import { formatCurrency, formatDate } from '../utils/formatters'
import { getProductColorImages } from '../utils/storeHelpers'

function ProductDetailsContent({ id }) {
  const navigate = useNavigate()
  const {
    products,
    getProductById,
    reviews,
    addReview,
    recentlyViewed,
    trackRecentlyViewed,
  } = useProducts()
  const { addToCart } = useCart()
  const { isInWishlist, toggleWishlist } = useWishlist()
  const { isInCompare, toggleCompare } = useCompare()

  const product = getProductById(id)
  const productId = product?.id

  const [selectedImageIdx, setSelectedImageIdx] = useState(0)
  const [selectedColor, setSelectedColor] = useState(
    () => product?.colors?.[0]?.name || 'Standard'
  )
  const [selectedVariant, setSelectedVariant] = useState(
    () => product?.variants?.[0] || 'Standard'
  )
  const [quantity, setQuantity] = useState(1)
  const [activeTab, setActiveTab] = useState('overview')
  const [zoomModalOpen, setZoomModalOpen] = useState(false)
  const [isHoverZoom, setIsHoverZoom] = useState(false)
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 })

  // Review form state
  const [reviewerName, setReviewerName] = useState('')
  const [reviewRating, setReviewRating] = useState(5)
  const [reviewComment, setReviewComment] = useState('')

  useEffect(() => {
    if (productId) {
      trackRecentlyViewed(productId)
    }
  }, [productId, trackRecentlyViewed])

  const relatedProducts = useMemo(() => {
    if (!product) return []
    return products
      .filter((p) => p.category === product.category && p.id !== product.id)
      .slice(0, 4)
  }, [products, product])

  const bundleAccessory = useMemo(() => {
    if (!product) return null
    return (
      products.find(
        (p) => p.category === 'accessories' && p.id !== product.id && p.stock > 0
      ) || null
    )
  }, [products, product])

  const recentProducts = useMemo(() => {
    return recentlyViewed
      .filter((vid) => vid !== id)
      .map((vid) => products.find((p) => p.id === vid))
      .filter(Boolean)
      .slice(0, 4)
  }, [recentlyViewed, products, id])

  const productReviews = useMemo(() => {
    if (!product) return []
    return reviews.filter((r) => r.productId === product.id)
  }, [reviews, product])

  const images = useMemo(() => {
    if (!product) return ['']
    const colorImgs = getProductColorImages(product, selectedColor)
    return colorImgs.length ? colorImgs : ['']
  }, [product, selectedColor])
  const safeImageIdx = selectedImageIdx < images.length ? selectedImageIdx : 0

  if (!product) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-[#101828]">Product Not Found</h1>
        <p className="mt-2 text-sm text-[#667085]">
          The requested item may have been removed or moved.
        </p>
        <Link
          to="/shop"
          className="mt-6 inline-flex rounded-xl bg-[#2563EB] px-6 py-2.5 text-sm font-semibold text-white"
        >
          Back to Shop
        </Link>
      </div>
    )
  }

  const wishlisted = isInWishlist(product.id)
  const compared = isInCompare(product.id)
  const outOfStock = product.stock <= 0

  const handleSelectColor = (colorName) => {
    setSelectedColor(colorName)
    setSelectedImageIdx(0)
    setIsHoverZoom(false)
  }

  const handleAddToCart = () => {
    addToCart(product, {
      color: selectedColor,
      variant: selectedVariant,
      quantity,
    })
  }

  const handleBuyNow = () => {
    addToCart(product, {
      color: selectedColor,
      variant: selectedVariant,
      quantity,
    })
    navigate('/checkout')
  }

  const handleAddBundle = () => {
    addToCart(product, { color: selectedColor, variant: selectedVariant, quantity: 1 })
    if (bundleAccessory) {
      addToCart(bundleAccessory, { quantity: 1 })
    }
  }

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100
    setZoomOrigin({ x, y })
  }

  const handleSubmitReview = async (e) => {
    e.preventDefault()
    if (!reviewerName.trim() || !reviewComment.trim()) return
    try {
      await addReview({
        productId: product.id,
        productName: product.name,
        customerName: reviewerName.trim(),
        role: 'Verified NEXORA Buyer',
        rating: reviewRating,
        comment: reviewComment.trim(),
      })
      setReviewerName('')
      setReviewComment('')
      setReviewRating(5)
    } catch {
      // Toast handled by ProductContext
    }
  }

  return (
    <div className="bg-white py-8 sm:py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs
          items={[
            { label: 'Shop', to: '/shop' },
            {
              label: product.category.replace('-', ' '),
              to: `/category/${product.category}`,
            },
            { label: product.name },
          ]}
        />

        {/* Top Product Split */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
          {/* Left: Gallery */}
          <div className="lg:col-span-6 space-y-4">
            <div
              onMouseEnter={() => setIsHoverZoom(true)}
              onMouseLeave={() => setIsHoverZoom(false)}
              onMouseMove={handleMouseMove}
              onClick={() => setZoomModalOpen(true)}
              className="relative aspect-square overflow-hidden rounded-2xl border border-[#E5E7EB] bg-[#F5F7FA] cursor-zoom-in group"
            >
              <img
                src={images[safeImageIdx]}
                alt={`${product.name} - ${selectedColor}`}
                style={
                  isHoverZoom
                    ? {
                        transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                        transform: 'scale(1.65)',
                      }
                    : undefined
                }
                className="h-full w-full object-contain p-8 transition-transform duration-200"
              />
              {product.discount > 0 && (
                <span className="absolute top-4 left-4 rounded-lg bg-[#EF4444] px-2.5 py-1 text-xs font-bold text-white">
                  Save {product.discount}%
                </span>
              )}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  setZoomModalOpen(true)
                }}
                aria-label="Enlarge image"
                className="absolute bottom-4 right-4 flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white/95 px-3 py-1.5 text-xs font-semibold text-[#101828] shadow-sm"
              >
                <ZoomIn className="h-3.5 w-3.5" />
                Zoom
              </button>
            </div>

            {images.length > 1 && (
              <div className="flex items-center gap-3 overflow-x-auto pb-1">
                {images.map((img, idx) => (
                  <button
                    key={`${img}-${idx}`}
                    type="button"
                    onClick={() => setSelectedImageIdx(idx)}
                    className={`h-20 w-20 shrink-0 rounded-xl border p-2 bg-[#F5F7FA] transition-all ${
                      idx === safeImageIdx
                        ? 'border-[#2563EB] ring-2 ring-[#2563EB]/20'
                        : 'border-[#E5E7EB] hover:border-[#98A2B3]'
                    }`}
                  >
                    <ProductImage
                      src={img}
                      alt={`${product.name} - ${selectedColor} view ${idx + 1}`}
                      category={product.category}
                      className="h-full w-full"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Info & Purchase Controls */}
          <div className="lg:col-span-6 flex flex-col">
            <div className="flex items-center justify-between gap-4">
              <Link
                to={`/shop?brand=${encodeURIComponent(product.brand)}`}
                className="text-xs font-bold uppercase tracking-wider text-[#2563EB] hover:underline"
              >
                {product.brand}
              </Link>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
                  outOfStock
                    ? 'bg-red-50 text-[#EF4444]'
                    : product.stock <= 6
                      ? 'bg-amber-50 text-amber-700'
                      : 'bg-green-50 text-[#16A34A]'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    outOfStock
                      ? 'bg-[#EF4444]'
                      : product.stock <= 6
                        ? 'bg-amber-500'
                        : 'bg-[#16A34A]'
                  }`}
                />
                {outOfStock
                  ? 'Out of Stock'
                  : product.stock <= 6
                    ? `Low Stock (${product.stock} left)`
                    : 'In Stock & Ready to Ship'}
              </span>
            </div>

            <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#101828]">
              {product.name}
            </h1>

            <div className="mt-3 flex items-center gap-3">
              <RatingStars rating={product.rating} reviewCount={product.reviewCount} size="md" />
              <span className="text-xs text-[#667085]">|</span>
              <button
                type="button"
                onClick={() => setActiveTab('reviews')}
                className="text-xs font-semibold text-[#2563EB] hover:underline"
              >
                Read reviews
              </button>
            </div>

            {/* Pricing */}
            <div className="mt-5 rounded-xl bg-[#F5F7FA] border border-[#E5E7EB] p-4">
              <div className="flex items-baseline gap-3 flex-wrap">
                <span className="text-3xl font-extrabold text-[#101828]">
                  {formatCurrency(product.price)}
                </span>
                {product.originalPrice > product.price && (
                  <>
                    <span className="text-base text-[#667085] line-through">
                      {formatCurrency(product.originalPrice)}
                    </span>
                    <span className="rounded-md bg-[#16A34A]/10 px-2 py-0.5 text-xs font-bold text-[#16A34A]">
                      Save {formatCurrency(product.originalPrice - product.price)} ({product.discount}% off)
                    </span>
                  </>
                )}
              </div>
              <p className="mt-1.5 text-xs text-[#667085]">
                Inclusive of all taxes · Free Express Delivery above ₹999
              </p>
            </div>

            <p className="mt-5 text-sm text-[#667085] leading-relaxed">
              {product.description}
            </p>

            {/* Color Options */}
            {product.colors?.length > 0 && (
              <div className="mt-6">
                <p className="text-xs font-bold uppercase tracking-wider text-[#101828] mb-2.5">
                  Color: <span className="font-semibold text-[#667085]">{selectedColor}</span>
                </p>
                <div className="flex flex-wrap items-center gap-2.5">
                  {product.colors.map((c) => {
                    const active = selectedColor === c.name
                    return (
                      <button
                        key={c.name}
                        type="button"
                        aria-pressed={active}
                        onClick={() => handleSelectColor(c.name)}
                        className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all ${
                          active
                            ? 'border-[#2563EB] bg-blue-50/70 text-[#2563EB] ring-2 ring-[#2563EB]/20'
                            : 'border-[#E5E7EB] bg-white text-[#101828] hover:border-[#98A2B3]'
                        }`}
                      >
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-black/15"
                          style={{ backgroundColor: c.hex }}
                        />
                        {c.name}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Variants */}
            {product.variants?.length > 0 && (
              <div className="mt-5">
                <p className="text-xs font-bold uppercase tracking-wider text-[#101828] mb-2.5">
                  Configuration
                </p>
                <div className="flex flex-wrap items-center gap-2.5">
                  {product.variants.map((variant) => {
                    const active = selectedVariant === variant
                    return (
                      <button
                        key={variant}
                        type="button"
                        onClick={() => setSelectedVariant(variant)}
                        className={`rounded-lg border px-3.5 py-2 text-xs font-semibold transition-all ${
                          active
                            ? 'border-[#2563EB] bg-[#2563EB] text-white'
                            : 'border-[#E5E7EB] bg-white text-[#101828] hover:border-[#2563EB]/50'
                        }`}
                      >
                        {variant}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Quantity + Primary Buttons */}
            <div className="mt-6 pt-6 border-t border-[#E5E7EB] space-y-3">
              <div className="flex flex-wrap items-center gap-3">
                <div className="inline-flex items-center rounded-xl border border-[#E5E7EB] bg-[#F5F7FA]">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="p-3 text-[#101828] hover:text-[#2563EB]"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-10 text-center text-sm font-bold text-[#101828]">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setQuantity((q) => Math.min(Math.max(1, product.stock), q + 1))
                    }
                    aria-label="Increase quantity"
                    className="p-3 text-[#101828] hover:text-[#2563EB]"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={outOfStock}
                  onClick={handleAddToCart}
                  className="flex-1 min-w-[160px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#101828] px-6 py-3.5 text-sm font-semibold text-white hover:bg-[#1E293B] disabled:opacity-50 transition-all"
                >
                  <ShoppingCart className="h-4 w-4" />
                  Add to Cart
                </button>

                <button
                  type="button"
                  disabled={outOfStock}
                  onClick={handleBuyNow}
                  className="flex-1 min-w-[150px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-6 py-3.5 text-sm font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50 transition-all"
                >
                  <Zap className="h-4 w-4" />
                  Buy Now
                </button>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => toggleWishlist(product.id, product.name)}
                  className={`flex-1 inline-flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-semibold transition-all ${
                    wishlisted
                      ? 'border-[#EF4444]/40 bg-red-50 text-[#EF4444]'
                      : 'border-[#E5E7EB] bg-white text-[#101828] hover:bg-[#F5F7FA]'
                  }`}
                >
                  <Heart className={`h-4 w-4 ${wishlisted ? 'fill-[#EF4444]' : ''}`} />
                  {wishlisted ? 'Saved in Wishlist' : 'Add to Wishlist'}
                </button>
                <button
                  type="button"
                  onClick={() => toggleCompare(product.id, product.name)}
                  className={`flex-1 inline-flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-semibold transition-all ${
                    compared
                      ? 'border-[#2563EB] bg-blue-50 text-[#2563EB]'
                      : 'border-[#E5E7EB] bg-white text-[#101828] hover:bg-[#F5F7FA]'
                  }`}
                >
                  <GitCompareArrows className="h-4 w-4" />
                  {compared ? 'Added to Compare' : 'Compare'}
                </button>
              </div>
            </div>

            {/* Trust Badges */}
            <div className="mt-6 grid grid-cols-3 gap-2.5 pt-5 border-t border-[#E5E7EB]">
              <div className="flex items-center gap-2 text-xs text-[#667085]">
                <Truck className="h-4 w-4 text-[#2563EB] shrink-0" />
                <span>Free Delivery ₹999+</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-[#667085]">
                <ShieldCheck className="h-4 w-4 text-[#2563EB] shrink-0" />
                <span>1-Yr Official Warranty</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-[#667085]">
                <RotateCcw className="h-4 w-4 text-[#2563EB] shrink-0" />
                <span>7-Day Easy Returns</span>
              </div>
            </div>
          </div>
        </div>

        {/* Frequently Bought Together */}
        {bundleAccessory && (
          <div className="mt-12 rounded-2xl border border-[#E5E7EB] bg-[#F5F7FA] p-6">
            <h2 className="text-lg font-bold text-[#101828] mb-4">
              Frequently Bought Together
            </h2>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-3 rounded-xl bg-white border border-[#E5E7EB] p-3">
                  <ProductImage
                    src={product.images?.[0]}
                    alt={product.name}
                    category={product.category}
                    className="h-14 w-14 rounded-lg p-1"
                  />
                  <div>
                    <p className="text-xs font-bold text-[#101828] line-clamp-1 max-w-[180px]">
                      {product.name}
                    </p>
                    <p className="text-xs font-semibold text-[#2563EB]">
                      {formatCurrency(product.price)}
                    </p>
                  </div>
                </div>
                <Plus className="h-5 w-5 text-[#667085]" />
                <Link
                  to={`/product/${bundleAccessory.id}`}
                  className="flex items-center gap-3 rounded-xl bg-white border border-[#E5E7EB] p-3 hover:border-[#2563EB]/40"
                >
                  <ProductImage
                    src={bundleAccessory.images?.[0]}
                    alt={bundleAccessory.name}
                    category={bundleAccessory.category}
                    className="h-14 w-14 rounded-lg p-1"
                  />
                  <div>
                    <p className="text-xs font-bold text-[#101828] line-clamp-1 max-w-[180px]">
                      {bundleAccessory.name}
                    </p>
                    <p className="text-xs font-semibold text-[#2563EB]">
                      {formatCurrency(bundleAccessory.price)}
                    </p>
                  </div>
                </Link>
              </div>

              <div className="flex items-center gap-4">
                <div>
                  <p className="text-xs text-[#667085]">Combo Total</p>
                  <p className="text-xl font-extrabold text-[#101828]">
                    {formatCurrency(product.price + bundleAccessory.price)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddBundle}
                  className="rounded-xl bg-[#2563EB] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors"
                >
                  Add Both to Cart
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Product Detail Tabs */}
        <div className="mt-12">
          <div className="flex items-center gap-2 overflow-x-auto border-b border-[#E5E7EB] pb-px">
            {[
              { id: 'overview', label: 'Overview & Features' },
              { id: 'specs', label: 'Technical Specifications' },
              { id: 'reviews', label: `Customer Reviews (${productReviews.length})` },
              { id: 'shipping', label: 'Shipping & Returns' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`whitespace-nowrap px-4 py-3 text-sm font-semibold border-b-2 transition-colors ${
                  activeTab === tab.id
                    ? 'border-[#2563EB] text-[#2563EB]'
                    : 'border-transparent text-[#667085] hover:text-[#101828]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="py-8">
            {activeTab === 'overview' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div>
                  <h3 className="text-lg font-bold text-[#101828] mb-3">
                    Product Overview
                  </h3>
                  <p className="text-sm text-[#667085] leading-relaxed">
                    {product.description}
                  </p>
                </div>
                <div>
                  <h3 className="text-lg font-bold text-[#101828] mb-3">
                    Key Highlights
                  </h3>
                  <ul className="space-y-2.5">
                    {(product.features || []).map((feat, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-2.5 text-sm text-[#101828]"
                      >
                        <Check className="h-4 w-4 text-[#16A34A] shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {activeTab === 'specs' && (
              <div className="max-w-3xl overflow-hidden rounded-xl border border-[#E5E7EB]">
                <table className="w-full text-sm">
                  <tbody className="divide-y divide-[#E5E7EB]">
                    <tr className="bg-[#F5F7FA]">
                      <th className="w-1/3 px-4 py-3 text-left font-semibold text-[#101828]">
                        Brand
                      </th>
                      <td className="px-4 py-3 text-[#667085]">{product.brand}</td>
                    </tr>
                    {Object.entries(product.specs || {}).map(([key, val], idx) => (
                      <tr key={key} className={idx % 2 === 0 ? 'bg-white' : 'bg-[#F5F7FA]'}>
                        <th className="w-1/3 px-4 py-3 text-left font-semibold text-[#101828]">
                          {key}
                        </th>
                        <td className="px-4 py-3 text-[#667085]">{val}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === 'reviews' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <div className="lg:col-span-7 space-y-4">
                  {productReviews.length > 0 ? (
                    productReviews.map((rev) => (
                      <div
                        key={rev.id}
                        className="rounded-xl border border-[#E5E7EB] p-5 bg-white"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-bold text-[#101828]">
                            {rev.customerName}
                          </span>
                          <span className="text-xs text-[#667085]">
                            {formatDate(rev.date)}
                          </span>
                        </div>
                        <RatingStars rating={rev.rating} />
                        <p className="mt-2.5 text-sm text-[#667085] leading-relaxed">
                          {rev.comment}
                        </p>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-[#667085]">
                      No written reviews yet for this model. Be the first to review it!
                    </p>
                  )}
                </div>

                <form
                  onSubmit={handleSubmitReview}
                  className="lg:col-span-5 rounded-xl border border-[#E5E7EB] bg-[#F5F7FA] p-5 space-y-4 h-fit"
                >
                  <h3 className="text-base font-bold text-[#101828]">
                    Write a Customer Review
                  </h3>
                  <div>
                    <label className="block text-xs font-semibold text-[#101828] mb-1">
                      Your Name
                    </label>
                    <input
                      type="text"
                      required
                      value={reviewerName}
                      onChange={(e) => setReviewerName(e.target.value)}
                      placeholder="e.g. Siddharth Rao"
                      className="w-full rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-sm outline-none focus:border-[#2563EB]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#101828] mb-1">
                      Rating
                    </label>
                    <div className="flex items-center gap-1.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setReviewRating(star)}
                          className="p-1"
                        >
                          <Star
                            className={`h-5 w-5 ${
                              star <= reviewRating
                                ? 'fill-amber-400 text-amber-400'
                                : 'fill-[#E5E7EB] text-[#E5E7EB]'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#101828] mb-1">
                      Review
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                      placeholder="Share your experience with build quality, battery, or performance..."
                      className="w-full rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-sm outline-none focus:border-[#2563EB]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full rounded-xl bg-[#2563EB] py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
                  >
                    Submit Review
                  </button>
                </form>
              </div>
            )}

            {activeTab === 'shipping' && (
              <div className="max-w-3xl space-y-4 text-sm text-[#667085]">
                <div className="rounded-xl border border-[#E5E7EB] p-5">
                  <h4 className="font-bold text-[#101828] mb-1">
                    Fast & Insured Nationwide Shipping
                  </h4>
                  <p>
                    Orders above ₹999 qualify for free express delivery across 18,000+ PIN codes. Most metro orders arrive within 24–48 hours in tamper-evident packaging.
                  </p>
                </div>
                <div className="rounded-xl border border-[#E5E7EB] p-5">
                  <h4 className="font-bold text-[#101828] mb-1">
                    7-Day Replacement & Returns
                  </h4>
                  <p>
                    Received a defective or damaged item? Request an instant doorstep replacement or full refund within 7 days of delivery with original box and accessories.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <section className="mt-10 pt-10 border-t border-[#E5E7EB]">
            <h2 className="text-xl sm:text-2xl font-bold text-[#101828] mb-6">
              Related Products
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5 sm:gap-5">
              {relatedProducts.map((rel) => (
                <ProductCard key={rel.id} product={rel} />
              ))}
            </div>
          </section>
        )}

        {/* Recently Viewed */}
        {recentProducts.length > 0 && (
          <section className="mt-12 pt-10 border-t border-[#E5E7EB]">
            <h2 className="text-xl sm:text-2xl font-bold text-[#101828] mb-6">
              Recently Viewed
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5 sm:gap-5">
              {recentProducts.map((rec) => (
                <ProductCard key={rec.id} product={rec} />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Lightbox Modal */}
      {zoomModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#101828]/80 p-4 backdrop-blur-xs"
          onClick={() => setZoomModalOpen(false)}
        >
          <div
            className="animate-modal-in relative max-w-2xl w-full rounded-2xl bg-white p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setZoomModalOpen(false)}
              aria-label="Close zoom preview"
              className="absolute top-4 right-4 rounded-lg p-1.5 text-[#667085] hover:bg-[#F5F7FA]"
            >
              <X className="h-5 w-5" />
            </button>
            <img
              src={images[safeImageIdx]}
              alt={`${product.name} - ${selectedColor}`}
              className="mx-auto max-h-[70vh] object-contain"
            />
          </div>
        </div>
      )}
    </div>
  )
}

export default function ProductDetails() {
  const { id } = useParams()
  return <ProductDetailsContent key={id} id={id} />
}
