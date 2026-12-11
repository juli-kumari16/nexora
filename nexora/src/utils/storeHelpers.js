export const safeReadStorage = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key)
    return raw !== null ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

export const safeWriteStorage = (key, value) => {
  try {
    if (value === undefined) {
      localStorage.removeItem(key)
    } else {
      localStorage.setItem(key, JSON.stringify(value))
    }
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export const DEMO_COUPONS = {
  NEXORA10: {
    code: 'NEXORA10',
    type: 'percent',
    value: 10,
    maxDiscount: 15000,
    minOrder: 1000,
    label: '10% off (up to ₹15,000)',
  },
  TECH500: {
    code: 'TECH500',
    type: 'flat',
    value: 500,
    minOrder: 4999,
    label: '₹500 off orders above ₹4,999',
  },
  WELCOME15: {
    code: 'WELCOME15',
    type: 'percent',
    value: 15,
    maxDiscount: 5000,
    minOrder: 2000,
    label: '15% off first order (up to ₹5,000)',
  },
}

export const ORDER_STATUS_STEPS = [
  'Order Placed',
  'Confirmed',
  'Processing',
  'Shipped',
  'Out for Delivery',
  'Delivered',
]

export const SORT_OPTIONS = [
  { value: 'recommended', label: 'Recommended' },
  { value: 'popularity', label: 'Popularity' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'newest', label: 'Newest First' },
  { value: 'rating', label: 'Highest Rated' },
  { value: 'discount', label: 'Biggest Discount' },
]

export function applyProductSort(list, sortKey) {
  const arr = [...list]
  switch (sortKey) {
    case 'popularity':
      return arr.sort((a, b) => (b.reviewCount || 0) - (a.reviewCount || 0))
    case 'price-asc':
      return arr.sort((a, b) => a.price - b.price)
    case 'price-desc':
      return arr.sort((a, b) => b.price - a.price)
    case 'newest':
      return arr.sort((a, b) => Number(b.newArrival) - Number(a.newArrival))
    case 'rating':
      return arr.sort((a, b) => (b.rating || 0) - (a.rating || 0))
    case 'discount':
      return arr.sort((a, b) => (b.discount || 0) - (a.discount || 0))
    default:
      return arr.sort(
        (a, b) =>
          Number(b.featured) - Number(a.featured) ||
          (b.rating || 0) - (a.rating || 0)
      )
  }
}

export function getColorEntry(product, colorName) {
  const colors = product?.colors
  if (!Array.isArray(colors) || colors.length === 0) return null
  if (colorName) {
    const target = String(colorName).trim().toLowerCase()
    const match = colors.find(
      (c) => String(c?.name || '').trim().toLowerCase() === target
    )
    if (match) return match
  }
  return colors[0] || null
}

export function getProductColorImages(product, colorName) {
  if (!product) return []
  const entry = getColorEntry(product, colorName)
  if (Array.isArray(entry?.images) && entry.images.length > 0) {
    return entry.images.filter(Boolean)
  }
  return Array.isArray(product.images) ? product.images.filter(Boolean) : []
}

export function getProductPrimaryImage(product, colorName) {
  const images = getProductColorImages(product, colorName)
  return images[0] || product?.images?.[0] || ''
}

export function getSpecOptionsForCategory(categorySlug, products) {
  const catProducts = products.filter((p) => p.category === categorySlug)
  const extract = (key) =>
    Array.from(new Set(catProducts.map((p) => p.specs?.[key]).filter(Boolean)))

  if (categorySlug === 'smartphones') {
    return [
      { key: 'RAM', label: 'RAM', values: ['6GB', '8GB', '12GB'] },
      { key: 'Storage', label: 'Storage', values: ['128GB', '256GB'] },
      { key: '5G Support', label: '5G Connectivity', values: ['Yes'] },
      { key: 'Battery', label: 'Battery Capacity', values: ['3000–4000 mAh', '5000 mAh'] },
    ]
  }
  if (categorySlug === 'laptops') {
    return [
      { key: 'Processor', label: 'Processor', values: ['Apple M', 'Intel Core Ultra', 'Intel Core i9'] },
      { key: 'RAM', label: 'RAM', values: ['16GB', '32GB'] },
      { key: 'Storage', label: 'Storage', values: ['512GB', '1TB'] },
      { key: 'Graphics', label: 'Graphics', values: ['Integrated', 'NVIDIA RTX'] },
      { key: 'Screen Size', label: 'Screen Size', values: ['13.4"', '14', '15.3"', '16.0"'] },
    ]
  }
  if (categorySlug === 'audio') {
    return [
      { key: 'Type', label: 'Audio Type', values: ['Headphones', 'Earbuds', 'Speaker'] },
      { key: 'Connectivity', label: 'Connection', values: ['Wireless', 'Wired'] },
      { key: 'Noise Cancellation', label: 'Noise Cancellation', values: ['Active', 'Passive', 'None'] },
    ]
  }
  if (categorySlug === 'smart-watches') {
    return [
      { key: 'Compatibility', label: 'Compatibility', values: ['iOS', 'Android'] },
      { key: 'Display', label: 'Display', values: ['OLED', 'AMOLED'] },
      { key: 'Battery', label: 'Battery Life', values: ['18 Hours', '40 Hours', '80 Hours'] },
    ]
  }
  const subTypes = extract('Type')
  if (subTypes.length > 0) {
    return [{ key: 'Type', label: 'Type', values: subTypes }]
  }
  return []
}
