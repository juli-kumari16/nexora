import { BANNER_IMAGES, CATEGORY_IMAGES, PRODUCT_IMAGES } from '../assets/images'

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001/api'

try {
  localStorage.removeItem('nexora_jwt_v1')
} catch {
  // Ignore storage errors in private mode
}

// Build bidirectional lookup maps for local bundled asset keys <-> Vite URLs
const ALL_ASSET_MAP = {
  ...BANNER_IMAGES,
  ...CATEGORY_IMAGES,
  ...PRODUCT_IMAGES,
}

const REVERSE_ASSET_MAP = new Map()
for (const [key, url] of Object.entries(PRODUCT_IMAGES)) {
  if (url && !REVERSE_ASSET_MAP.has(url)) REVERSE_ASSET_MAP.set(url, key)
}
for (const [key, url] of Object.entries(BANNER_IMAGES)) {
  if (url && !REVERSE_ASSET_MAP.has(url)) REVERSE_ASSET_MAP.set(url, key)
}
for (const [key, url] of Object.entries(CATEGORY_IMAGES)) {
  if (url && !REVERSE_ASSET_MAP.has(url)) REVERSE_ASSET_MAP.set(url, key)
}

export const resolveAsset = (val) => {
  if (!val || typeof val !== 'string') return ''
  return ALL_ASSET_MAP[val] || val
}

export const serializeAsset = (val) => {
  if (!val || typeof val !== 'string') return ''
  return REVERSE_ASSET_MAP.get(val) || val
}

export const normalizeProduct = (p) => {
  if (!p) return p
  return {
    ...p,
    id: p.legacyId || p.id || p._id,
    images: Array.isArray(p.images) ? p.images.map(resolveAsset) : [],
    colors: Array.isArray(p.colors)
      ? p.colors.map((c) => ({
          ...c,
          images: Array.isArray(c.images) ? c.images.map(resolveAsset) : [],
        }))
      : [],
  }
}

export const serializeProductPayload = (p) => {
  const payload = { ...p }
  if (Array.isArray(payload.images)) {
    payload.images = payload.images.map(serializeAsset)
  }
  if (Array.isArray(payload.colors)) {
    payload.colors = payload.colors.map((c) => ({
      ...c,
      images: Array.isArray(c.images) ? c.images.map(serializeAsset) : [],
    }))
  }
  return payload
}

export const normalizeCategory = (c) =>
  c ? { ...c, id: c.slug || c.id || c._id, image: resolveAsset(c.image) } : c

export const normalizeStoreConfig = (cfg) => {
  if (!cfg) return cfg
  return {
    ...cfg,
    heroSlides: Array.isArray(cfg.heroSlides)
      ? cfg.heroSlides.map((s) => ({ ...s, image: resolveAsset(s.image) }))
      : [],
    promoBanner: cfg.promoBanner
      ? { ...cfg.promoBanner, image: resolveAsset(cfg.promoBanner.image) }
      : {},
  }
}

export const normalizeOrder = (o) => {
  if (!o) return o
  return {
    ...o,
    id: o.orderId || o.id || o._id,
    items: Array.isArray(o.items)
      ? o.items.map((item) => ({ ...item, image: resolveAsset(item.image) }))
      : [],
  }
}

export async function apiRequest(endpoint, { method = 'GET', body, headers = {} } = {}) {
  const config = {
    method,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
  }

  if (body !== undefined) {
    config.body = typeof body === 'string' ? body : JSON.stringify(body)
  }

  const res = await fetch(`${API_BASE_URL}${endpoint}`, config)
  let data
  try {
    data = await res.json()
  } catch {
    data = {}
  }

  if (!res.ok) {
    const err = new Error(data.message || `Request failed with status ${res.status}`)
    err.status = res.status
    err.data = data
    throw err
  }

  return data
}

export const authApi = {
  register: (payload) => apiRequest('/auth/register', { method: 'POST', body: payload }),
  login: (payload) => apiRequest('/auth/login', { method: 'POST', body: payload }),
  logout: () => apiRequest('/auth/logout', { method: 'POST' }),
  getMe: () => apiRequest('/auth/me'),
  adminRegister: (payload) => apiRequest('/auth/admin/register', { method: 'POST', body: payload }),
  adminLogin: (payload) => apiRequest('/auth/admin/login', { method: 'POST', body: payload }),
  adminLogout: () => apiRequest('/auth/admin/logout', { method: 'POST' }),
  getAdminMe: () => apiRequest('/auth/admin/me'),
  updateProfile: (payload) => apiRequest('/auth/profile', { method: 'PUT', body: payload }),
  changePassword: (payload) => apiRequest('/auth/password', { method: 'PUT', body: payload }),
  getAddresses: () => apiRequest('/auth/addresses'),
  addAddress: (payload) => apiRequest('/auth/addresses', { method: 'POST', body: payload }),
  setDefaultAddress: (id) => apiRequest(`/auth/addresses/${id}/default`, { method: 'PUT' }),
  deleteAddress: (id) => apiRequest(`/auth/addresses/${id}`, { method: 'DELETE' }),
}

export const productsApi = {
  getAll: (params = '') => apiRequest(`/products${params}`),
  getById: (id) => apiRequest(`/products/${encodeURIComponent(id)}`),
  create: (payload) =>
    apiRequest('/products', { method: 'POST', body: serializeProductPayload(payload) }),
  update: (id, payload) =>
    apiRequest(`/products/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: serializeProductPayload(payload),
    }),
  remove: (id) =>
    apiRequest(`/products/${encodeURIComponent(id)}`, { method: 'DELETE' }),
}

export const catalogApi = {
  getCategories: () => apiRequest('/categories'),
  createCategory: (payload) =>
    apiRequest('/categories', {
      method: 'POST',
      body: { ...payload, image: serializeAsset(payload.image) },
    }),
  getBrands: () => apiRequest('/brands'),
  createBrand: (payload) => apiRequest('/brands', { method: 'POST', body: payload }),
  getStoreConfig: () => apiRequest('/store-config'),
  updateStoreConfig: (payload) => {
    const clean = { ...payload }
    if (Array.isArray(clean.heroSlides)) {
      clean.heroSlides = clean.heroSlides.map((s) => ({
        ...s,
        image: serializeAsset(s.image),
      }))
    }
    if (clean.promoBanner) {
      clean.promoBanner = {
        ...clean.promoBanner,
        image: serializeAsset(clean.promoBanner.image),
      }
    }
    return apiRequest('/store-config', { method: 'PUT', body: clean })
  },
}

export const cartApi = {
  get: () => apiRequest('/cart'),
  add: (payload) => apiRequest('/cart', { method: 'POST', body: payload }),
  updateQty: (itemKey, quantity) =>
    apiRequest(`/cart/${encodeURIComponent(itemKey)}`, {
      method: 'PUT',
      body: { quantity },
    }),
  removeItem: (itemKey) =>
    apiRequest(`/cart/${encodeURIComponent(itemKey)}`, { method: 'DELETE' }),
  clear: () => apiRequest('/cart', { method: 'DELETE' }),
}

export const wishlistApi = {
  get: () => apiRequest('/wishlist'),
  add: (productId) => apiRequest('/wishlist', { method: 'POST', body: { productId } }),
  remove: (productId) =>
    apiRequest(`/wishlist/${encodeURIComponent(productId)}`, { method: 'DELETE' }),
  clear: () => apiRequest('/wishlist', { method: 'DELETE' }),
}

export const ordersApi = {
  create: (payload) => apiRequest('/orders', { method: 'POST', body: payload }),
  getMyOrders: () => apiRequest('/orders/my'),
  getById: (id) => apiRequest(`/orders/${encodeURIComponent(id)}`),
  track: (orderId) => apiRequest(`/orders/track/${encodeURIComponent(orderId)}`),
  cancel: (id, reason) =>
    apiRequest(`/orders/${encodeURIComponent(id)}/cancel`, {
      method: 'PUT',
      body: { reason },
    }),
}

export const paymentApi = {
  getConfig: () => apiRequest('/payment/config'),
  createOrder: (payload) =>
    apiRequest('/payment/create-order', { method: 'POST', body: payload }),
  verify: (payload) => apiRequest('/payment/verify', { method: 'POST', body: payload }),
  fail: (payload) => apiRequest('/payment/fail', { method: 'POST', body: payload }),
}

export const reviewsApi = {
  getAll: () => apiRequest('/reviews'),
  getForProduct: (productId) =>
    apiRequest(`/reviews/product/${encodeURIComponent(productId)}`),
  create: (payload) => apiRequest('/reviews', { method: 'POST', body: payload }),
  update: (id, payload) =>
    apiRequest(`/reviews/${encodeURIComponent(id)}`, { method: 'PUT', body: payload }),
  remove: (id) =>
    apiRequest(`/reviews/${encodeURIComponent(id)}`, { method: 'DELETE' }),
}

export const couponsApi = {
  validate: (code, subtotal) =>
    apiRequest('/coupons/validate', { method: 'POST', body: { code, subtotal } }),
  applyToCart: (code) =>
    apiRequest('/coupons/apply', { method: 'POST', body: { code } }),
  removeFromCart: () => apiRequest('/coupons/apply', { method: 'DELETE' }),
}

export const adminApi = {
  getStats: () => apiRequest('/admin/stats'),
  getOrders: () => apiRequest('/admin/orders'),
  getOrderById: (id) => apiRequest(`/admin/orders/${encodeURIComponent(id)}`),
  updateOrderStatus: (id, payload) =>
    apiRequest(`/admin/orders/${encodeURIComponent(id)}/status`, {
      method: 'PUT',
      body: payload,
    }),
  getCustomers: () => apiRequest('/admin/customers'),
  getInventory: () => apiRequest('/admin/inventory'),
  updateInventoryStock: (id, stock) =>
    apiRequest(`/admin/inventory/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: { stock },
    }),
  getCoupons: () => apiRequest('/admin/coupons'),
  createCoupon: (payload) => apiRequest('/admin/coupons', { method: 'POST', body: payload }),
  updateCoupon: (id, payload) =>
    apiRequest(`/admin/coupons/${encodeURIComponent(id)}`, { method: 'PUT', body: payload }),
  deleteCoupon: (id) =>
    apiRequest(`/admin/coupons/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  deleteReview: (id) =>
    apiRequest(`/admin/reviews/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  getChats: () => apiRequest('/admin/chats'),
  getChatById: (sessionId) => apiRequest(`/admin/chats/${encodeURIComponent(sessionId)}`),
  replyToChat: (sessionId, message) =>
    apiRequest(`/admin/chats/${encodeURIComponent(sessionId)}/reply`, {
      method: 'POST',
      body: { message },
    }),
  updateChatStatus: (sessionId, payload) =>
    apiRequest(`/admin/chats/${encodeURIComponent(sessionId)}/status`, {
      method: 'PATCH',
      body: payload,
    }),
  uploadImage: async ({ file, image, name, context = 'admin' }) => {
    const payloadImage = file ? await fileToDataUrl(file) : image
    const cleanName = name || file?.name?.replace(/\.[^/.]+$/, '') || 'nexora-upload'
    return apiRequest('/admin/upload-image', {
      method: 'POST',
      body: { image: payloadImage, name: cleanName, context },
    })
  },
  getMedia: () => apiRequest('/admin/media'),
}

export const fileToDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(new Error('Failed to read selected image file'))
    reader.readAsDataURL(file)
  })

export const uploadApi = {
  uploadImage: async ({ file, image, name, context = 'user' }) => {
    const payloadImage = file ? await fileToDataUrl(file) : image
    const cleanName = name || file?.name?.replace(/\.[^/.]+$/, '') || 'nexora-upload'
    return apiRequest('/upload/image', {
      method: 'POST',
      body: { image: payloadImage, name: cleanName, context },
    })
  },
}

export const chatApi = {
  getSession: (sessionId) =>
    apiRequest(`/chat/session?sessionId=${encodeURIComponent(sessionId)}`),
  sendMessage: (payload) =>
    apiRequest('/chat/message', { method: 'POST', body: payload }),
  requestHuman: (payload) =>
    apiRequest('/chat/handoff', { method: 'POST', body: payload }),
  switchToAi: (sessionId) =>
    apiRequest('/chat/ai', { method: 'POST', body: { sessionId } }),
}
