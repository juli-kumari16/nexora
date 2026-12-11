import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import {
  Search,
  User,
  Heart,
  ShoppingCart,
  Menu,
  X,
  GitCompareArrows,
  ChevronRight,
  ArrowUpRight,
} from 'lucide-react'
import { useCart } from '../../context/CartContext'
import { useWishlist } from '../../context/WishlistContext'
import { useCompare } from '../../context/CompareContext'
import { useProducts } from '../../context/ProductContext'
import { useAuth } from '../../context/AuthContext'
import { formatCurrency } from '../../utils/formatters'
import ProductImage from '../common/ProductImage'

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Shop', to: '/shop' },
  { label: 'Smartphones', to: '/category/smartphones' },
  { label: 'Laptops', to: '/category/laptops' },
  { label: 'Audio', to: '/category/audio' },
  { label: 'Wearables', to: '/category/wearables' },
  { label: 'Gaming', to: '/category/gaming' },
  { label: 'Accessories', to: '/category/accessories' },
  { label: 'Deals', to: '/shop?deals=true', isDeal: true },
]

export default function Header() {
  const navigate = useNavigate()
  const { totalItems } = useCart()
  const { wishlistCount } = useWishlist()
  const { compareCount } = useCompare()
  const { products } = useProducts()
  const { isAuthenticated, user } = useAuth()

  const [searchQuery, setSearchQuery] = useState('')
  const [searchFocused, setSearchFocused] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const searchRef = useRef(null)

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setSearchFocused(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    if (!mobileMenuOpen) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prevOverflow
    }
  }, [mobileMenuOpen])

  const suggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return []
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          (p.subCategory && p.subCategory.toLowerCase().includes(q))
      )
      .slice(0, 6)
  }, [searchQuery, products])

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    const trimmed = searchQuery.trim()
    setSearchFocused(false)
    setMobileMenuOpen(false)
    if (trimmed) {
      navigate(`/shop?q=${encodeURIComponent(trimmed)}`)
    } else {
      navigate('/shop')
    }
  }

  return (
    <>
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-[#E5E7EB]">
      {/* Main Header Row */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 sm:h-[72px] flex items-center justify-between gap-3 sm:gap-6">
        {/* Mobile Menu Button + Logo */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open navigation menu"
            className="lg:hidden rounded-lg p-2 text-[#101828] hover:bg-[#F5F7FA] transition-colors"
          >
            <Menu className="h-5 w-5" />
          </button>

          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#101828] text-white font-extrabold text-lg tracking-tight group-hover:bg-[#2563EB] transition-colors">
              N
              <span className="h-1.5 w-1.5 rounded-full bg-[#2563EB] group-hover:bg-white ml-0.5 mb-2.5" />
            </div>
            <div className="flex flex-col leading-none">
              <span className="text-lg sm:text-xl font-extrabold tracking-tight text-[#101828]">
                NEXORA
              </span>
              <span className="hidden sm:block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#667085]">
                Precision Tech
              </span>
            </div>
          </Link>
        </div>

        {/* Desktop Search Bar */}
        <div ref={searchRef} className="relative hidden md:block flex-1 max-w-xl">
          <form onSubmit={handleSearchSubmit} className="relative flex items-center">
            <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#667085]" />
            <input
              type="search"
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                setSearchFocused(true)
              }}
              placeholder="Search smartphones, laptops, Sony ANC, Apple Watch..."
              className="w-full rounded-xl border border-[#E5E7EB] bg-[#F5F7FA] py-2.5 pl-10 pr-20 text-sm text-[#101828] placeholder-[#667085] outline-none transition-all focus:border-[#2563EB] focus:bg-white focus:ring-2 focus:ring-[#2563EB]/15"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-16 text-xs text-[#667085] hover:text-[#101828] px-1.5 py-0.5"
              >
                Clear
              </button>
            )}
            <button
              type="submit"
              className="absolute right-1.5 rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8] transition-colors"
            >
              Search
            </button>
          </form>

          {/* Search Suggestions Dropdown */}
          {searchFocused && searchQuery.trim().length > 0 && (
            <div className="animate-fade-up absolute left-0 right-0 top-full mt-2 rounded-xl border border-[#E5E7EB] bg-white shadow-xl shadow-slate-900/10 overflow-hidden z-50">
              {suggestions.length > 0 ? (
                <div>
                  <div className="px-4 py-2 bg-[#F5F7FA] border-b border-[#E5E7EB] flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#667085]">
                      Matching Products
                    </span>
                    <button
                      type="button"
                      onClick={handleSearchSubmit}
                      className="text-xs font-semibold text-[#2563EB] hover:underline flex items-center gap-1"
                    >
                      View all results <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <ul className="divide-y divide-[#E5E7EB]">
                    {suggestions.map((item) => (
                      <li key={item.id}>
                        <Link
                          to={`/product/${item.id}`}
                          onClick={() => setSearchFocused(false)}
                          className="flex items-center gap-3 px-4 py-2.5 hover:bg-[#F5F7FA] transition-colors"
                        >
                          <ProductImage
                            src={item.images?.[0]}
                            alt={item.name}
                            category={item.category}
                            className="h-10 w-10 rounded-lg p-1 shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-[#101828] truncate">
                              {item.name}
                            </p>
                            <p className="text-xs text-[#667085]">
                              {item.brand} · {item.subCategory || item.category}
                            </p>
                          </div>
                          <span className="text-sm font-bold text-[#101828] shrink-0">
                            {formatCurrency(item.price)}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <div className="px-4 py-6 text-center">
                  <p className="text-sm font-medium text-[#101828]">
                    No quick matches for &ldquo;{searchQuery}&rdquo;
                  </p>
                  <p className="text-xs text-[#667085] mt-1">
                    Press Enter to search across the full catalog.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Action Icons */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <Link
            to="/compare"
            title="Compare Products"
            className="hidden sm:inline-flex relative items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-medium text-[#101828] hover:bg-[#F5F7FA] transition-colors"
          >
            <GitCompareArrows className="h-5 w-5 text-[#667085]" />
            <span className="hidden xl:inline text-xs font-semibold">Compare</span>
            {compareCount > 0 && (
              <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#2563EB] px-1 text-[10px] font-bold text-white">
                {compareCount}
              </span>
            )}
          </Link>

          <Link
            to={isAuthenticated ? '/account' : '/login'}
            title={isAuthenticated ? user?.name : 'Sign In'}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-medium text-[#101828] hover:bg-[#F5F7FA] transition-colors"
          >
            <User className="h-5 w-5 text-[#101828]" />
            <span className="hidden xl:inline text-xs font-semibold max-w-[90px] truncate">
              {isAuthenticated ? user?.name?.split(' ')[0] : 'Account'}
            </span>
          </Link>

          <Link
            to="/wishlist"
            aria-label="Wishlist"
            className="relative inline-flex items-center justify-center rounded-lg p-2 text-[#101828] hover:bg-[#F5F7FA] transition-colors"
          >
            <Heart className="h-5 w-5" />
            {wishlistCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#101828] px-1 text-[10px] font-bold text-white">
                {wishlistCount}
              </span>
            )}
          </Link>

          <Link
            to="/cart"
            aria-label="Shopping Cart"
            className="relative inline-flex items-center gap-2 rounded-lg bg-[#F5F7FA] border border-[#E5E7EB] px-3 py-2 text-[#101828] hover:border-[#2563EB]/40 hover:bg-blue-50/50 transition-all"
          >
            <ShoppingCart className="h-4.5 w-4.5 text-[#101828]" />
            <span className="hidden sm:inline text-xs font-semibold">Cart</span>
            <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#2563EB] px-1.5 text-[11px] font-bold text-white">
              {totalItems}
            </span>
          </Link>
        </div>
      </div>

      {/* Mobile Search Bar */}
      <div className="md:hidden px-4 pb-3">
        <form onSubmit={handleSearchSubmit} className="relative flex items-center">
          <Search className="pointer-events-none absolute left-3 h-4 w-4 text-[#667085]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search electronics, brands, deals..."
            className="w-full rounded-lg border border-[#E5E7EB] bg-[#F5F7FA] py-2 pl-9 pr-16 text-sm text-[#101828] placeholder-[#667085] outline-none focus:border-[#2563EB] focus:bg-white"
          />
          <button
            type="submit"
            className="absolute right-1.5 rounded-md bg-[#2563EB] px-2.5 py-1 text-xs font-semibold text-white"
          >
            Go
          </button>
        </form>
      </div>

      {/* Desktop Category Navigation */}
      <nav
        aria-label="Category Navigation"
        className="hidden lg:block border-t border-[#E5E7EB] bg-white"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-11 flex items-center justify-between">
          <div className="flex items-center gap-1">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.label}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `px-3 py-1.5 rounded-lg text-[13px] font-medium transition-colors ${
                    item.isDeal
                      ? 'text-[#EF4444] hover:bg-red-50 font-semibold'
                      : isActive
                        ? 'text-[#2563EB] bg-blue-50/70 font-semibold'
                        : 'text-[#101828] hover:text-[#2563EB] hover:bg-[#F5F7FA]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </div>

          <div className="flex items-center gap-4 text-xs font-medium text-[#667085]">
            <Link to="/track-order" className="hover:text-[#2563EB] transition-colors">
              Track Order
            </Link>
          </div>
        </div>
      </nav>
    </header>

      {/* Mobile Navigation Drawer rendered outside sticky backdrop-blur header */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-[60] lg:hidden flex h-[100dvh]">
          <div
            className="fixed inset-0 bg-[#101828]/50 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 flex w-80 max-w-[85vw] flex-col bg-white h-full shadow-2xl">
            <div className="flex items-center justify-between px-5 h-16 shrink-0 border-b border-[#E5E7EB]">
              <span className="text-lg font-extrabold tracking-tight text-[#101828]">
                NEXORA
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-lg p-1.5 text-[#667085] hover:bg-[#F5F7FA]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-1">
              {NAV_LINKS.map((item) => (
                <Link
                  key={item.label}
                  to={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium ${
                    item.isDeal
                      ? 'text-[#EF4444] bg-red-50/50 font-semibold'
                      : 'text-[#101828] hover:bg-[#F5F7FA]'
                  }`}
                >
                  <span>{item.label}</span>
                  <ChevronRight className="h-4 w-4 text-[#98A2B3]" />
                </Link>
              ))}

              <div className="pt-4 mt-4 border-t border-[#E5E7EB] space-y-1">
                <Link
                  to="/compare"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium text-[#101828] hover:bg-[#F5F7FA]"
                >
                  <span>Compare Products ({compareCount}/3)</span>
                  <ChevronRight className="h-4 w-4 text-[#98A2B3]" />
                </Link>
                <Link
                  to="/track-order"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium text-[#101828] hover:bg-[#F5F7FA]"
                >
                  <span>Track Order</span>
                  <ChevronRight className="h-4 w-4 text-[#98A2B3]" />
                </Link>
                <Link
                  to={isAuthenticated ? '/account' : '/login'}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium text-[#101828] hover:bg-[#F5F7FA]"
                >
                  <span>{isAuthenticated ? 'My Account' : 'Sign In / Register'}</span>
                  <ChevronRight className="h-4 w-4 text-[#98A2B3]" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
