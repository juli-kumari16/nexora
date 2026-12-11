import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Save } from 'lucide-react'
import { useProducts } from '../../context/ProductContext'
import ImageUploader from '../../components/common/ImageUploader'
import { calculateDiscountPercent } from '../../utils/formatters'
import { PRODUCT_IMAGES } from '../../assets/images'

export default function AdminProductForm() {
  const { id } = useParams()
  const { loading, getProductById } = useProducts()

  const isEditing = Boolean(id)
  const existing = id ? getProductById(id) : null

  if (isEditing && loading && !existing) {
    return (
      <div className="max-w-3xl rounded-2xl border border-[#E5E7EB] bg-white p-8 text-center text-sm text-[#667085]">
        Loading product details...
      </div>
    )
  }

  return <AdminProductFormInner key={existing?.id || id || 'new'} id={id} existing={existing} />
}

function AdminProductFormInner({ id, existing }) {
  const navigate = useNavigate()
  const { products, categories, brands, addProduct, updateProduct } = useProducts()
  const isEditing = Boolean(id)

  const [form, setForm] = useState(() => {
    if (existing) {
      return {
        name: existing.name || '',
        brand: existing.brand || brands[0]?.name || 'Apple',
        category: existing.category || categories[0]?.slug || 'smartphones',
        subCategory: existing.subCategory || '',
        price: String(existing.price ?? ''),
        originalPrice: String(existing.originalPrice ?? existing.price ?? ''),
        stock: String(existing.stock ?? 0),
        imageUrl: existing.images?.[0] || '',
        extraImages: (existing.images || []).slice(1),
        description: existing.description || '',
        specsText: Object.entries(existing.specs || {})
          .map(([k, v]) => `${k}: ${v}`)
          .join('\n'),
        isFeatured: Boolean(existing.isFeatured),
        isBestSeller: Boolean(existing.isBestSeller),
        isDeal: Boolean(existing.isDeal),
      }
    }
    return {
      name: '',
      brand: brands[0]?.name || 'Apple',
      category: categories[0]?.slug || 'smartphones',
      subCategory: '',
      price: '',
      originalPrice: '',
      stock: '15',
      imageUrl: '',
      extraImages: [],
      description: '',
      specsText: 'Processor: Custom Flagship\nRAM: 8GB\nStorage: 256GB',
      isFeatured: false,
      isBestSeller: false,
      isDeal: false,
    }
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const parseSpecs = (text) => {
    const specs = {}
    text.split('\n').forEach((line) => {
      const idx = line.indexOf(':')
      if (idx > 0) {
        const key = line.slice(0, idx).trim()
        const val = line.slice(idx + 1).trim()
        if (key && val) specs[key] = val
      }
    })
    return specs
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.name.trim()) {
      setError('Product name is required.')
      return
    }
    const price = Number(form.price)
    if (!price || price <= 0) {
      setError('Selling price must be greater than 0.')
      return
    }

    const originalPrice = Number(form.originalPrice) || price
    const allImages = [
      form.imageUrl.trim() || PRODUCT_IMAGES.defaultProduct,
      ...(form.extraImages || []).map((u) => u.trim()).filter(Boolean),
    ]

    const payload = {
      name: form.name.trim(),
      brand: form.brand.trim(),
      category: form.category,
      subCategory: form.subCategory.trim() || form.category,
      price,
      originalPrice,
      discount: calculateDiscountPercent(price, originalPrice),
      stock: Math.max(0, Math.floor(Number(form.stock) || 0)),
      description: form.description.trim() || 'Official NEXORA curated hardware.',
      images: allImages,
      specs: parseSpecs(form.specsText),
      isFeatured: form.isFeatured,
      isBestSeller: form.isBestSeller,
      isDeal: form.isDeal,
    }

    setError('')
    setSaving(true)
    try {
      if (isEditing && existing) {
        await updateProduct(existing.id, payload)
      } else {
        await addProduct(payload)
      }
      navigate('/admin/products')
    } catch (err) {
      setError(err.message || 'Failed to save product.')
    } finally {
      setSaving(false)
    }
  }

  if (isEditing && !existing && products.length > 0) {
    return (
      <div className="max-w-2xl rounded-2xl border border-[#E5E7EB] bg-white p-8 text-center space-y-4">
        <h2 className="text-xl font-bold text-[#101828]">Product Not Found</h2>
        <p className="text-sm text-[#667085]">
          Could not find a product matching ID &ldquo;{id}&rdquo;.
        </p>
        <Link
          to="/admin/products"
          className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Products
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <Link
            to="/admin/products"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:underline mb-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Products
          </Link>
          <h2 className="text-2xl font-extrabold tracking-tight text-[#101828]">
            {isEditing ? `Edit Product` : 'Add New Product'}
          </h2>
          <p className="text-sm text-[#667085]">
            {isEditing
              ? `Updating catalog item ${existing?.name || id}`
              : 'Create a new electronics product in your MongoDB catalog.'}
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-[#E5E7EB] bg-white p-6 space-y-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#101828] mb-1">
              Product Name *
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-xl border border-[#E5E7EB] bg-[#F5F7FA] px-3.5 py-2.5 text-sm outline-none focus:border-[#2563EB] focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#101828] mb-1">
              Brand *
            </label>
            <select
              value={form.brand}
              onChange={(e) => setForm({ ...form, brand: e.target.value })}
              className="w-full rounded-xl border border-[#E5E7EB] bg-[#F5F7FA] px-3.5 py-2.5 text-sm"
            >
              {brands.map((b) => (
                <option key={b.id} value={b.name}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#101828] mb-1">
              Category *
            </label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="w-full rounded-xl border border-[#E5E7EB] bg-[#F5F7FA] px-3.5 py-2.5 text-sm"
            >
              {categories.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.shortName || c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#101828] mb-1">
              Selling Price (₹) *
            </label>
            <input
              type="number"
              required
              min={1}
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              className="w-full rounded-xl border border-[#E5E7EB] bg-[#F5F7FA] px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#101828] mb-1">
              Original MRP (₹)
            </label>
            <input
              type="number"
              min={0}
              value={form.originalPrice}
              onChange={(e) => setForm({ ...form, originalPrice: e.target.value })}
              className="w-full rounded-xl border border-[#E5E7EB] bg-[#F5F7FA] px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#101828] mb-1">
              Stock Quantity *
            </label>
            <input
              type="number"
              required
              min={0}
              value={form.stock}
              onChange={(e) => setForm({ ...form, stock: e.target.value })}
              className="w-full rounded-xl border border-[#E5E7EB] bg-[#F5F7FA] px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="sm:col-span-2 space-y-3">
            <ImageUploader
              label="Primary Product Image (Uploaded to ImgBB)"
              value={form.imageUrl}
              onChange={(url) => setForm((prev) => ({ ...prev, imageUrl: url }))}
              context="products"
              placeholder="Upload product image or paste URL"
            />
            {(form.extraImages || []).map((extraUrl, idx) => (
              <div key={idx} className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[#667085]">
                    Gallery Image #{idx + 2}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        extraImages: prev.extraImages.filter((_, i) => i !== idx),
                      }))
                    }
                    className="text-[11px] font-semibold text-[#EF4444] hover:underline"
                  >
                    Remove
                  </button>
                </div>
                <ImageUploader
                  label=""
                  value={extraUrl}
                  onChange={(url) =>
                    setForm((prev) => ({
                      ...prev,
                      extraImages: prev.extraImages.map((item, i) => (i === idx ? url : item)),
                    }))
                  }
                  context="products"
                  placeholder="Upload gallery photo"
                />
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                setForm((prev) => ({
                  ...prev,
                  extraImages: [...(prev.extraImages || []), ''],
                }))
              }
              className="text-xs font-semibold text-[#2563EB] hover:underline"
            >
              + Add Another Gallery Image
            </button>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#101828] mb-1">
              Description
            </label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-xl border border-[#E5E7EB] bg-[#F5F7FA] px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#101828] mb-1">
              Specifications (Key: Value per line)
            </label>
            <textarea
              rows={3}
              value={form.specsText}
              onChange={(e) => setForm({ ...form, specsText: e.target.value })}
              className="w-full rounded-xl border border-[#E5E7EB] bg-[#F5F7FA] px-3.5 py-2.5 text-xs font-mono"
            />
          </div>

          <div className="sm:col-span-2 flex flex-wrap gap-5 pt-1">
            {[
              { key: 'isFeatured', label: 'Featured Product' },
              { key: 'isBestSeller', label: 'Best Seller' },
              { key: 'isDeal', label: 'Flash Deal' },
            ].map(({ key, label }) => (
              <label key={key} className="inline-flex items-center gap-2 text-xs font-semibold text-[#101828]">
                <input
                  type="checkbox"
                  checked={Boolean(form[key])}
                  onChange={(e) => setForm({ ...form, [key]: e.target.checked })}
                  className="h-4 w-4 accent-[#2563EB]"
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </div>

        {error && <p className="text-xs font-medium text-[#EF4444]">{error}</p>}

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E5E7EB]">
          <Link
            to="/admin/products"
            className="rounded-xl border border-[#E5E7EB] px-4 py-2.5 text-sm font-semibold text-[#667085] hover:bg-[#F5F7FA]"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? 'Saving...' : isEditing ? 'Update Product' : 'Create Product'}</span>
          </button>
        </div>
      </form>
    </div>
  )
}
