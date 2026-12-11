import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  GitCompareArrows,
  Plus,
  X,
  ShoppingCart,
  Trash2,
  CheckCircle2,
} from 'lucide-react'
import { useCompare } from '../context/CompareContext'
import { useProducts } from '../context/ProductContext'
import { useCart } from '../context/CartContext'
import Breadcrumbs from '../components/common/Breadcrumbs'
import ProductImage from '../components/common/ProductImage'
import RatingStars from '../components/common/RatingStars'
import { formatCurrency } from '../utils/formatters'

export default function Compare() {
  const { compareIds, addToCompare, removeFromCompare, clearCompare, maxCompare } =
    useCompare()
  const { products } = useProducts()
  const { addToCart } = useCart()

  const [highlightDiffs, setHighlightDiffs] = useState(true)
  const [selectedToAdd, setSelectedToAdd] = useState('')

  const comparedProducts = useMemo(
    () =>
      compareIds
        .map((id) => products.find((p) => p.id === id))
        .filter(Boolean),
    [compareIds, products]
  )

  const addableProducts = useMemo(
    () => products.filter((p) => !compareIds.includes(p.id)),
    [products, compareIds]
  )

  const allSpecKeys = useMemo(() => {
    const keys = new Set()
    comparedProducts.forEach((p) => {
      Object.keys(p.specs || {}).forEach((k) => keys.add(k))
    })
    return Array.from(keys)
  }, [comparedProducts])

  const handleAddSelect = (e) => {
    const pid = e.target.value
    if (!pid) return
    const prod = products.find((p) => p.id === pid)
    addToCompare(pid, prod?.name)
    setSelectedToAdd('')
  }

  const rowHasDifference = (values) => {
    if (values.length < 2) return false
    const normalized = values.map((v) => String(v ?? '—').trim().toLowerCase())
    return new Set(normalized).size > 1
  }

  return (
    <div className="bg-[#F5F7FA] min-h-screen py-8 sm:py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs items={[{ label: 'Compare Products' }]} />

        <div className="mt-4 mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#101828]">
              Compare Specifications
            </h1>
            <p className="mt-1 text-sm text-[#667085]">
              Compare up to {maxCompare} electronics side-by-side ({comparedProducts.length}/{maxCompare} selected)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {comparedProducts.length >= 2 && (
              <label className="inline-flex items-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2 text-xs font-semibold text-[#101828] cursor-pointer">
                <input
                  type="checkbox"
                  checked={highlightDiffs}
                  onChange={(e) => setHighlightDiffs(e.target.checked)}
                  className="h-4 w-4 rounded border-[#D0D5DD] text-[#2563EB]"
                />
                Highlight Differences
              </label>
            )}
            {comparedProducts.length > 0 && (
              <button
                type="button"
                onClick={clearCompare}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-white px-4 py-2 text-xs font-semibold text-[#EF4444] hover:bg-red-50 transition-colors"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear Comparison
              </button>
            )}
          </div>
        </div>

        {comparedProducts.length === 0 ? (
          <div className="rounded-2xl border border-[#E5E7EB] bg-white py-16 px-6 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-[#2563EB]">
              <GitCompareArrows className="h-7 w-7" />
            </div>
            <h2 className="text-xl font-bold text-[#101828]">No products to compare</h2>
            <p className="mt-1.5 text-sm text-[#667085] max-w-md mx-auto">
              Select a product below or tap the compare icon on any product card to inspect specs side by side.
            </p>
            <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3 max-w-md mx-auto">
              <select
                value={selectedToAdd}
                onChange={handleAddSelect}
                className="w-full rounded-xl border border-[#E5E7EB] bg-[#F5F7FA] px-4 py-2.5 text-sm text-[#101828]"
              >
                <option value="">+ Select a product to compare...</option>
                {addableProducts.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.brand} — {p.name} ({formatCurrency(p.price)})
                  </option>
                ))}
              </select>
              <Link
                to="/shop"
                className="shrink-0 rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
              >
                Browse Shop
              </Link>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-[#E5E7EB] bg-white overflow-x-auto shadow-xs">
            <table className="w-full min-w-[680px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#E5E7EB]">
                  <th className="w-52 p-5 align-top bg-[#F5F7FA]">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#667085]">
                      Products
                    </p>
                    {comparedProducts.length < maxCompare && (
                      <div className="mt-4">
                        <label className="block text-[11px] font-semibold text-[#101828] mb-1.5">
                          Add another product
                        </label>
                        <select
                          value={selectedToAdd}
                          onChange={handleAddSelect}
                          className="w-full rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-2 text-xs text-[#101828] outline-none focus:border-[#2563EB]"
                        >
                          <option value="">+ Add product...</option>
                          {addableProducts.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </th>

                  {comparedProducts.map((product) => (
                    <th key={product.id} className="p-5 align-top border-l border-[#E5E7EB]">
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => removeFromCompare(product.id)}
                          aria-label={`Remove ${product.name}`}
                          className="absolute -top-1 -right-1 rounded-full border border-[#E5E7EB] bg-white p-1 text-[#667085] hover:text-[#EF4444]"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                        <Link to={`/product/${product.id}`} className="block">
                          <ProductImage
                            src={product.images?.[0]}
                            alt={product.name}
                            category={product.category}
                            className="mx-auto h-36 w-36 rounded-xl p-3 mb-3"
                          />
                        </Link>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#2563EB]">
                          {product.brand}
                        </span>
                        <Link
                          to={`/product/${product.id}`}
                          className="mt-0.5 block text-sm font-bold text-[#101828] hover:text-[#2563EB] line-clamp-2"
                        >
                          {product.name}
                        </Link>
                        <div className="mt-2">
                          <RatingStars rating={product.rating} reviewCount={product.reviewCount} />
                        </div>
                        <p className="mt-2 text-lg font-extrabold text-[#101828]">
                          {formatCurrency(product.price)}
                        </p>
                        <button
                          type="button"
                          disabled={product.stock <= 0}
                          onClick={() => addToCart(product)}
                          className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#2563EB] px-3 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50"
                        >
                          <ShoppingCart className="h-3.5 w-3.5" />
                          Add to Cart
                        </button>
                      </div>
                    </th>
                  ))}

                  {comparedProducts.length < maxCompare && (
                    <th className="p-5 align-middle border-l border-[#E5E7EB] text-center bg-[#F5F7FA]/40">
                      <div className="flex flex-col items-center justify-center gap-2 py-8">
                        <div className="flex h-11 w-11 items-center justify-center rounded-full border border-dashed border-[#D0D5DD] bg-white text-[#667085]">
                          <Plus className="h-5 w-5" />
                        </div>
                        <p className="text-xs font-semibold text-[#667085]">
                          Select another item
                        </p>
                        <select
                          value={selectedToAdd}
                          onChange={handleAddSelect}
                          className="mt-1 max-w-[180px] rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs text-[#101828]"
                        >
                          <option value="">Choose product...</option>
                          {addableProducts.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </th>
                  )}
                </tr>
              </thead>

              <tbody className="divide-y divide-[#E5E7EB] text-sm">
                {/* Brand Row */}
                <tr
                  className={
                    highlightDiffs &&
                    rowHasDifference(comparedProducts.map((p) => p.brand))
                      ? 'bg-blue-50/40'
                      : ''
                  }
                >
                  <td className="px-5 py-3.5 font-semibold text-[#101828] bg-[#F5F7FA]">
                    Brand
                  </td>
                  {comparedProducts.map((p) => (
                    <td key={p.id} className="px-5 py-3.5 border-l border-[#E5E7EB] text-[#667085]">
                      {p.brand}
                    </td>
                  ))}
                  {comparedProducts.length < maxCompare && (
                    <td className="border-l border-[#E5E7EB]" />
                  )}
                </tr>

                {/* Price Row */}
                <tr
                  className={
                    highlightDiffs &&
                    rowHasDifference(comparedProducts.map((p) => p.price))
                      ? 'bg-blue-50/40'
                      : ''
                  }
                >
                  <td className="px-5 py-3.5 font-semibold text-[#101828] bg-[#F5F7FA]">
                    Price
                  </td>
                  {comparedProducts.map((p) => (
                    <td
                      key={p.id}
                      className="px-5 py-3.5 border-l border-[#E5E7EB] font-bold text-[#101828]"
                    >
                      {formatCurrency(p.price)}
                      {p.discount > 0 && (
                        <span className="ml-2 text-xs font-semibold text-[#EF4444]">
                          (-{p.discount}%)
                        </span>
                      )}
                    </td>
                  ))}
                  {comparedProducts.length < maxCompare && (
                    <td className="border-l border-[#E5E7EB]" />
                  )}
                </tr>

                {/* Stock Row */}
                <tr>
                  <td className="px-5 py-3.5 font-semibold text-[#101828] bg-[#F5F7FA]">
                    Availability
                  </td>
                  {comparedProducts.map((p) => (
                    <td key={p.id} className="px-5 py-3.5 border-l border-[#E5E7EB]">
                      {p.stock > 0 ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#16A34A]">
                          <CheckCircle2 className="h-3.5 w-3.5" /> In Stock ({p.stock})
                        </span>
                      ) : (
                        <span className="text-xs font-semibold text-[#EF4444]">Out of Stock</span>
                      )}
                    </td>
                  ))}
                  {comparedProducts.length < maxCompare && (
                    <td className="border-l border-[#E5E7EB]" />
                  )}
                </tr>

                {/* Dynamic Spec Rows */}
                {allSpecKeys.map((specKey) => {
                  const vals = comparedProducts.map((p) => p.specs?.[specKey] || '—')
                  const diff = highlightDiffs && rowHasDifference(vals)
                  return (
                    <tr key={specKey} className={diff ? 'bg-blue-50/45' : ''}>
                      <td className="px-5 py-3.5 font-semibold text-[#101828] bg-[#F5F7FA]">
                        <div className="flex items-center justify-between gap-2">
                          <span>{specKey}</span>
                          {diff && (
                            <span className="rounded bg-[#2563EB]/10 px-1.5 py-0.5 text-[10px] font-bold text-[#2563EB]">
                              Diff
                            </span>
                          )}
                        </div>
                      </td>
                      {comparedProducts.map((p) => (
                        <td
                          key={p.id}
                          className={`px-5 py-3.5 border-l border-[#E5E7EB] ${
                            diff ? 'font-medium text-[#101828]' : 'text-[#667085]'
                          }`}
                        >
                          {p.specs?.[specKey] || '—'}
                        </td>
                      ))}
                      {comparedProducts.length < maxCompare && (
                        <td className="border-l border-[#E5E7EB]" />
                      )}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
