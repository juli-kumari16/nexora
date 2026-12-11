import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import { useProducts } from '../../context/ProductContext'
import ProductImage from '../common/ProductImage'

export default function CategoryGrid() {
  const { categories } = useProducts()

  return (
    <section className="py-12 sm:py-16 bg-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#2563EB] mb-1.5">
              Curated Departments
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#101828]">
              Shop by Category
            </h2>
          </div>
          <Link
            to="/shop"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] hover:text-[#1D4ED8] transition-colors"
          >
            Browse All Products
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 sm:gap-4">
          {categories.slice(0, 8).map((cat) => {
            const targetPath = `/category/${cat.routeSlug || cat.slug}`
            return (
              <Link
                key={cat.id}
                to={targetPath}
                className="group flex flex-col items-center rounded-xl border border-[#E5E7EB] bg-white p-3.5 text-center transition-all duration-200 hover:-translate-y-0.5 hover:border-[#2563EB]/40 hover:shadow-md"
              >
                <div className="mb-3 aspect-square w-full overflow-hidden rounded-lg bg-[#F5F7FA] p-3">
                  <ProductImage
                    src={cat.image}
                    alt={cat.shortName || cat.name}
                    category={cat.slug}
                    className="h-full w-full"
                    imgClassName="group-hover:scale-108"
                  />
                </div>
                <h3 className="text-xs sm:text-sm font-semibold text-[#101828] group-hover:text-[#2563EB] transition-colors">
                  {cat.shortName || cat.name}
                </h3>
                <p className="mt-0.5 text-[11px] text-[#667085] line-clamp-1">
                  {cat.countLabel}
                </p>
              </Link>
            )
          })}
        </div>
      </div>
    </section>
  )
}
