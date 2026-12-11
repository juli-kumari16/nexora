import { Plus, Minus } from 'lucide-react'
import { useProducts } from '../../context/ProductContext'

export default function AdminInventory() {
  const { products, updateProduct } = useProducts()

  const outOfStock = products.filter((p) => p.stock === 0)
  const lowStock = products.filter((p) => p.stock > 0 && p.stock <= 8)
  const inStock = products.filter((p) => p.stock > 8)

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold tracking-tight text-[#101828]">
          Inventory Control
        </h2>
        <p className="text-sm text-[#667085]">
          Monitor stock quantities, low-stock alerts, and restock units instantaneously.
        </p>
      </div>

      {/* Summary Pills */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
          <p className="text-xs font-semibold uppercase text-[#667085]">Healthy Stock</p>
          <p className="mt-1 text-2xl font-extrabold text-[#16A34A]">{inStock.length}</p>
        </div>
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
          <p className="text-xs font-semibold uppercase text-[#667085]">Low-Stock Alerts</p>
          <p className="mt-1 text-2xl font-extrabold text-amber-600">{lowStock.length}</p>
        </div>
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
          <p className="text-xs font-semibold uppercase text-[#667085]">Out of Stock</p>
          <p className="mt-1 text-2xl font-extrabold text-[#EF4444]">{outOfStock.length}</p>
        </div>
      </div>

      <div className="rounded-2xl border border-[#E5E7EB] bg-white overflow-x-auto">
        <table className="w-full text-left text-sm min-w-[640px]">
          <thead>
            <tr className="border-b border-[#E5E7EB] bg-[#F5F7FA] text-xs font-bold uppercase text-[#667085]">
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Stock Quantity</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB]">
            {products.map((p) => {
              const status =
                p.stock === 0
                  ? { label: 'Out of Stock', cls: 'bg-red-50 text-[#EF4444]' }
                  : p.stock <= 8
                    ? { label: 'Low Stock', cls: 'bg-amber-50 text-amber-700' }
                    : { label: 'In Stock', cls: 'bg-green-50 text-[#16A34A]' }
              return (
                <tr key={p.id}>
                  <td className="px-4 py-3 font-semibold text-[#101828]">{p.name}</td>
                  <td className="px-4 py-3 capitalize text-[#667085]">
                    {p.category.replace('-', ' ')}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${status.cls}`}
                    >
                      {status.label}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          updateProduct(p.id, { stock: Math.max(0, p.stock - 1) })
                        }
                        className="rounded-lg border border-[#E5E7EB] p-1 hover:bg-[#F5F7FA]"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-8 text-center font-bold">{p.stock}</span>
                      <button
                        type="button"
                        onClick={() => updateProduct(p.id, { stock: p.stock + 5 })}
                        className="rounded-lg border border-[#E5E7EB] px-2 py-1 text-xs font-semibold text-[#2563EB] hover:bg-blue-50"
                      >
                        <Plus className="h-3.5 w-3.5 inline" />5
                      </button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
