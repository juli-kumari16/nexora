import { useEffect, useState } from 'react'
import { Plus, Trash2, Star, RotateCcw } from 'lucide-react'
import { useProducts } from '../../context/ProductContext'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { adminApi, catalogApi } from '../../services/api'
import ImageUploader from '../../components/common/ImageUploader'
import { formatCurrency, formatDate, slugify } from '../../utils/formatters'
import { CATEGORY_IMAGES } from '../../assets/images'

export function AdminCategories() {
  const { categories, products, addCategory } = useProducts()
  const [name, setName] = useState('')
  const [desc, setDesc] = useState('')
  const [image, setImage] = useState('')

  const handleAdd = (e) => {
    e.preventDefault()
    if (!name.trim()) return
    addCategory({
      slug: slugify(name),
      name: name.trim(),
      shortName: name.trim(),
      description: desc.trim() || 'Curated electronics category.',
      countLabel: 'New Collection',
      image: image.trim() || CATEGORY_IMAGES.headphones,
    })
    setName('')
    setDesc('')
    setImage('')
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-extrabold text-[#101828]">Categories</h2>
      <form
        onSubmit={handleAdd}
        className="rounded-2xl border border-[#E5E7EB] bg-white p-5 space-y-3"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="New category name"
            className="rounded-xl border border-[#E5E7EB] bg-[#F5F7FA] px-3.5 py-2 text-sm"
          />
          <input
            type="text"
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            placeholder="Short description"
            className="rounded-xl border border-[#E5E7EB] bg-[#F5F7FA] px-3.5 py-2 text-sm"
          />
        </div>
        <ImageUploader
          label="Category Image (Uploaded to ImgBB)"
          value={image}
          onChange={setImage}
          context="categories"
          placeholder="Upload category icon/image"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white"
        >
          <Plus className="h-4 w-4" /> Add Category
        </button>
      </form>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {categories.map((cat) => {
          const count = products.filter((p) => p.category === cat.slug).length
          return (
            <div key={cat.id} className="rounded-2xl border border-[#E5E7EB] bg-white p-5 flex gap-3.5 items-start">
              {cat.image && (
                <img
                  src={cat.image}
                  alt={cat.name}
                  className="h-12 w-12 rounded-xl border border-[#E5E7EB] bg-[#F5F7FA] object-contain p-1 shrink-0"
                />
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-1">
                  <h3 className="font-bold text-[#101828] truncate">{cat.name}</h3>
                  <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-[#2563EB]">
                    {count} items
                  </span>
                </div>
                <p className="text-xs text-[#667085] leading-relaxed">{cat.description}</p>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function AdminBrands() {
  const { brands, products, addBrand } = useProducts()
  const [name, setName] = useState('')
  const [tagline, setTagline] = useState('')
  const [logo, setLogo] = useState('')

  const handleAdd = (e) => {
    e.preventDefault()
    if (!name.trim()) return
    addBrand({
      name: name.trim(),
      tagline: tagline.trim() || 'Authorized Partner',
      monogram: name.trim().slice(0, 2).toUpperCase(),
      logo: logo.trim(),
    })
    setName('')
    setTagline('')
    setLogo('')
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-extrabold text-[#101828]">Brands</h2>
      <form
        onSubmit={handleAdd}
        className="rounded-2xl border border-[#E5E7EB] bg-white p-5 space-y-3"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Brand name (e.g. Logitech)"
            className="rounded-xl border border-[#E5E7EB] bg-[#F5F7FA] px-3.5 py-2 text-sm"
          />
          <input
            type="text"
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            placeholder="Tagline"
            className="rounded-xl border border-[#E5E7EB] bg-[#F5F7FA] px-3.5 py-2 text-sm"
          />
        </div>
        <ImageUploader
          label="Brand Logo (Uploaded to ImgBB)"
          value={logo}
          onChange={setLogo}
          context="brands"
          placeholder="Upload brand logo"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white"
        >
          <Plus className="h-4 w-4" /> Add Brand
        </button>
      </form>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {brands.map((b) => {
          const count = products.filter(
            (p) => p.brand.toLowerCase() === b.name.toLowerCase()
          ).length
          return (
            <div key={b.id} className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2 min-w-0">
                  {b.logo && (
                    <img
                      src={b.logo}
                      alt={b.name}
                      className="h-7 w-7 rounded-md border border-[#E5E7EB] object-contain p-0.5 shrink-0"
                    />
                  )}
                  <span className="font-bold text-[#101828] truncate">{b.name}</span>
                </div>
                <span className="text-xs font-semibold text-[#2563EB] shrink-0">
                  {count} products
                </span>
              </div>
              <p className="text-xs text-[#667085]">{b.tagline}</p>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function AdminCustomers() {
  const { adminOrders: orders } = useAuth()
  const [apiCustomers, setApiCustomers] = useState(null)

  useEffect(() => {
    let active = true
    adminApi
      .getCustomers()
      .then((res) => {
        if (active && Array.isArray(res?.customers)) {
          setApiCustomers(res.customers)
        }
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const customerMap = new Map()
  orders.forEach((o) => {
    const key = o.email || o.customerName
    const existing = customerMap.get(key) || {
      name: o.customerName,
      email: o.email,
      phone: o.phone,
      ordersCount: 0,
      totalSpent: 0,
      lastOrder: o.date,
    }
    existing.ordersCount += 1
    existing.totalSpent += o.total || 0
    customerMap.set(key, existing)
  })
  const customers = apiCustomers || Array.from(customerMap.values())

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-extrabold text-[#101828]">Customers</h2>
      <div className="rounded-2xl border border-[#E5E7EB] bg-white overflow-x-auto">
        <table className="w-full text-left text-sm min-w-[640px]">
          <thead>
            <tr className="border-b border-[#E5E7EB] bg-[#F5F7FA] text-xs font-bold uppercase text-[#667085]">
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Contact</th>
              <th className="px-4 py-3">Orders</th>
              <th className="px-4 py-3">Total Spent</th>
              <th className="px-4 py-3">Last Order</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB]">
            {customers.map((c) => (
              <tr key={c.email || c.name}>
                <td className="px-4 py-3 font-semibold text-[#101828]">{c.name}</td>
                <td className="px-4 py-3 text-xs text-[#667085]">
                  {c.email}
                  <br />
                  {c.phone}
                </td>
                <td className="px-4 py-3 font-semibold">{c.ordersCount}</td>
                <td className="px-4 py-3 font-bold text-[#101828]">
                  {formatCurrency(c.totalSpent)}
                </td>
                <td className="px-4 py-3 text-xs text-[#667085]">
                  {c.lastOrder ? formatDate(c.lastOrder) : 'No orders yet'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export function AdminReviews() {
  const { reviews, deleteReview } = useProducts()

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-extrabold text-[#101828]">
        Customer Reviews ({reviews.length})
      </h2>
      <div className="space-y-3">
        {reviews.map((rev) => (
          <div
            key={rev.id}
            className="rounded-2xl border border-[#E5E7EB] bg-white p-5 flex items-start justify-between gap-4"
          >
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm text-[#101828]">
                  {rev.customerName}
                </span>
                <span className="inline-flex items-center gap-0.5 text-xs font-bold text-amber-500">
                  <Star className="h-3.5 w-3.5 fill-amber-400" /> {rev.rating}
                </span>
                <span className="text-xs text-[#667085]">· {rev.productName}</span>
              </div>
              <p className="mt-1.5 text-sm text-[#667085]">{rev.comment}</p>
            </div>
            <button
              type="button"
              onClick={() => deleteReview(rev.id)}
              aria-label="Delete review"
              className="rounded-lg p-1.5 text-[#667085] hover:bg-red-50 hover:text-[#EF4444]"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}

export function AdminSettings() {
  const { resetDemoCatalog } = useProducts()
  const { showToast } = useToast()
  const [storeName, setStoreName] = useState('NEXORA')
  const [supportEmail, setSupportEmail] = useState('support@nexora.tech')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let active = true
    catalogApi
      .getStoreConfig()
      .then((res) => {
        if (!active || !res?.config) return
        if (res.config.storeName) setStoreName(res.config.storeName)
        if (res.config.supportEmail) setSupportEmail(res.config.supportEmail)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const handleSaveSettings = async () => {
    setSaving(true)
    try {
      await catalogApi.updateStoreConfig({
        storeName: storeName.trim(),
        supportEmail: supportEmail.trim(),
      })
      showToast('Store settings saved to MongoDB', 'success')
    } catch (err) {
      showToast(err.message || 'Failed to save store settings', 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <h2 className="text-2xl font-extrabold text-[#101828]">Store Settings</h2>
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 space-y-4">
        <div>
          <label className="block text-xs font-semibold text-[#101828] mb-1">
            Store Name
          </label>
          <input
            type="text"
            value={storeName}
            onChange={(e) => setStoreName(e.target.value)}
            className="w-full rounded-xl border border-[#E5E7EB] bg-[#F5F7FA] px-3.5 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#101828] mb-1">
            Support Email
          </label>
          <input
            type="email"
            value={supportEmail}
            onChange={(e) => setSupportEmail(e.target.value)}
            className="w-full rounded-xl border border-[#E5E7EB] bg-[#F5F7FA] px-3.5 py-2 text-sm"
          />
        </div>
        <button
          type="button"
          disabled={saving}
          onClick={handleSaveSettings}
          className="rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-60"
        >
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </div>

      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 space-y-3">
        <h3 className="text-base font-bold text-[#101828]">Demo Data Reset</h3>
        <p className="text-sm text-[#667085]">
          Restore the default 36+ NEXORA products, hero banners, and customer reviews if you want a clean slate.
        </p>
        <button
          type="button"
          onClick={resetDemoCatalog}
          className="inline-flex items-center gap-2 rounded-xl border border-[#EF4444]/30 bg-red-50 px-4 py-2 text-xs font-semibold text-[#EF4444] hover:bg-red-100"
        >
          <RotateCcw className="h-4 w-4" />
          Reset Catalog & Banners to Default
        </button>
      </div>
    </div>
  )
}
