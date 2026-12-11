import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Search, Pencil, Trash2 } from 'lucide-react'
import { useProducts } from '../../context/ProductContext'
import ProductImage from '../../components/common/ProductImage'
import { formatCurrency } from '../../utils/formatters'

export default function AdminProducts() {
  const { products, deleteProduct } = useProducts()
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return products
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
    )
  }, [products, query])

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-[#101828]">
            Product Management
          </h2>
          <p className="text-sm text-[#667085]">
            Add, edit, or remove electronics from your live storefront catalog ({products.length} total).
          </p>
        </div>

        <Link
          to="/admin/products/new"
          className="inline-flex items-center gap-2 self-start rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
        >
          <Plus className="h-4 w-4" />
          Add Product
        </Link>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#667085]" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search products by name, brand, or category..."
          className="w-full rounded-xl border border-[#E5E7EB] bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[#2563EB]"
        />
      </div>

      {/* Products Table */}
      <div className="rounded-2xl border border-[#E5E7EB] bg-white overflow-x-auto">
        <table className="w-full text-left text-sm min-w-[760px]">
          <thead>
            <tr className="border-b border-[#E5E7EB] bg-[#F5F7FA] text-xs font-bold uppercase text-[#667085]">
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">Brand</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Discount</th>
              <th className="px-4 py-3">Stock</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB]">
            {filtered.map((p) => (
              <tr key={p.id} className="hover:bg-[#F5F7FA]/60">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <ProductImage
                      src={p.images?.[0]}
                      alt={p.name}
                      category={p.category}
                      className="h-11 w-11 rounded-lg p-1 shrink-0"
                    />
                    <span className="font-semibold text-[#101828] max-w-[240px] truncate">
                      {p.name}
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3 text-[#667085]">{p.brand}</td>
                <td className="px-4 py-3 capitalize text-[#667085]">
                  {p.category.replace('-', ' ')}
                </td>
                <td className="px-4 py-3 font-bold text-[#101828]">
                  {formatCurrency(p.price)}
                </td>
                <td className="px-4 py-3">
                  {p.discount > 0 ? (
                    <span className="rounded bg-red-50 px-2 py-0.5 text-xs font-semibold text-[#EF4444]">
                      -{p.discount}%
                    </span>
                  ) : (
                    <span className="text-xs text-[#667085]">—</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      p.stock === 0
                        ? 'bg-red-50 text-[#EF4444]'
                        : p.stock <= 8
                          ? 'bg-amber-50 text-amber-700'
                          : 'bg-green-50 text-[#16A34A]'
                    }`}
                  >
                    {p.stock}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <Link
                      to={`/admin/products/${encodeURIComponent(p.id)}/edit`}
                      aria-label={`Edit ${p.name}`}
                      className="rounded-lg p-1.5 text-[#667085] hover:bg-blue-50 hover:text-[#2563EB]"
                    >
                      <Pencil className="h-4 w-4" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => deleteProduct(p.id)}
                      aria-label={`Delete ${p.name}`}
                      className="rounded-lg p-1.5 text-[#667085] hover:bg-red-50 hover:text-[#EF4444]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
