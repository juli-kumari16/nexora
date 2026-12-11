import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { useProducts } from '../context/ProductContext'
import ProductCard from '../components/products/ProductCard'
import HeroSlider from '../components/home/HeroSlider'
import CategoryGrid from '../components/home/CategoryGrid'
import TrendingCarousel from '../components/home/TrendingCarousel'
import PromoBanner from '../components/home/PromoBanner'
import BrandStrip from '../components/home/BrandStrip'
import ServiceBenefits from '../components/home/ServiceBenefits'
import CustomerReviews from '../components/home/CustomerReviews'
import NewsletterSection from '../components/home/NewsletterSection'

export default function Home() {
  const { products } = useProducts()

  const trendingProducts = useMemo(() => {
    const featured = products.filter((p) => p.featured)
    if (featured.length >= 8) return featured.slice(0, 8)
    const rest = products.filter((p) => !p.featured)
    return [...featured, ...rest].slice(0, 8)
  }, [products])

  const bestSellers = useMemo(() => {
    const best = products.filter((p) => p.bestSeller)
    if (best.length >= 8) return best.slice(0, 8)
    const rest = products.filter((p) => !p.bestSeller)
    return [...best, ...rest].slice(0, 8)
  }, [products])

  const newArrivals = useMemo(() => {
    const arrivals = products.filter((p) => p.newArrival)
    return arrivals.slice(0, 4)
  }, [products])

  return (
    <div>
      {/* SECTION 3: HERO SLIDER */}
      <HeroSlider />

      {/* SECTION 4: SHOP BY CATEGORY */}
      <CategoryGrid />

      {/* SECTION 5: TRENDING PRODUCTS (8 Products) */}
      <section className="py-12 sm:py-16 bg-[#F5F7FA] border-y border-[#E5E7EB]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#2563EB] mb-1.5">
                Most Wanted Hardware
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#101828]">
                Trending Right Now
              </h2>
            </div>
            <Link
              to="/shop?sort=popularity"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] hover:text-[#1D4ED8]"
            >
              View All Trending
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <TrendingCarousel products={trendingProducts} />
        </div>
      </section>

      {/* SECTION 6: PROMOTIONAL BANNER */}
      <PromoBanner />

      {/* SECTION 7: BEST SELLERS (8 Products) */}
      <section className="py-12 sm:py-16 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#2563EB] mb-1.5">
                Top Rated by Customers
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#101828]">
                Customer Favorites
              </h2>
            </div>
            <Link
              to="/shop?sort=rating"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] hover:text-[#1D4ED8]"
            >
              Explore Best Sellers
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
            {bestSellers.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 8: SHOP BY BRAND */}
      <BrandStrip />

      {/* SECTION 9: NEW ARRIVALS */}
      <section className="py-12 sm:py-16 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#2563EB] mb-1.5">
                Just Landed
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#101828]">
                New Arrivals
              </h2>
            </div>
            <Link
              to="/shop?sort=newest"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] hover:text-[#1D4ED8]"
            >
              See All New Drops
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5 sm:gap-5">
            {newArrivals.map((product) => (
              <ProductCard key={product.id} product={product} forceNewBadge />
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 10: WHY SHOP WITH NEXORA */}
      <ServiceBenefits />

      {/* SECTION 11: CUSTOMER REVIEWS */}
      <CustomerReviews />

      {/* SECTION 12: NEWSLETTER */}
      <NewsletterSection />
    </div>
  )
}
