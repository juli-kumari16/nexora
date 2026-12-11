/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { useProducts } from './ProductContext'
import { useAuth } from './AuthContext'
import { useToast } from './ToastContext'
import {
  cartApi,
  couponsApi,
  normalizeProduct,
  resolveAsset,
} from '../services/api'
import {
  DEMO_COUPONS,
  getProductPrimaryImage,
  safeReadStorage,
  safeWriteStorage,
} from '../utils/storeHelpers'

const CartContext = createContext(null)
const GUEST_CART_KEY = 'nexora_cart_v1'
const GUEST_COUPON_KEY = 'nexora_coupon_v1'

const buildItemKey = (productId, color, variant) =>
  `${productId}::${color || 'Standard'}::${variant || 'Standard'}`

export function CartProvider({ children }) {
  const { products } = useProducts()
  const { isAuthenticated, authLoading } = useAuth()
  const { showToast } = useToast()

  const [guestItems, setGuestItems] = useState(() =>
    safeReadStorage(GUEST_CART_KEY, [])
  )
  const [guestCoupon, setGuestCoupon] = useState(() =>
    safeReadStorage(GUEST_COUPON_KEY, null)
  )

  const [serverCart, setServerCart] = useState(null)
  const [cartLoading, setCartLoading] = useState(false)

  useEffect(() => {
    if (!isAuthenticated) {
      safeWriteStorage(GUEST_CART_KEY, guestItems)
    }
  }, [guestItems, isAuthenticated])

  useEffect(() => {
    if (!isAuthenticated) {
      safeWriteStorage(GUEST_COUPON_KEY, guestCoupon || undefined)
    }
  }, [guestCoupon, isAuthenticated])

  const applyServerCartResponse = useCallback((res) => {
    const normalizedItems = (res.items || []).map((entry) => ({
      ...entry,
      product: normalizeProduct(entry.product),
      image: resolveAsset(entry.image),
    }))
    setServerCart({
      items: normalizedItems,
      totalItems: res.totalItems || 0,
      subtotal: res.subtotal || 0,
      productSavings: res.productSavings || 0,
      couponDiscount: res.couponDiscount || 0,
      appliedCoupon: res.appliedCoupon?.code || null,
      shippingFee: res.shippingFee || 0,
      total: res.total || 0,
    })
  }, [])

  useEffect(() => {
    if (authLoading) return
    let cancelled = false
    if (!isAuthenticated) {
      Promise.resolve().then(() => {
        if (!cancelled) setServerCart(null)
      })
      return () => {
        cancelled = true
      }
    }

    const syncGuestAndFetchCart = async () => {
      setCartLoading(true)
      try {
        const pendingGuest = safeReadStorage(GUEST_CART_KEY, [])
        if (pendingGuest.length > 0) {
          for (const g of pendingGuest) {
            try {
              await cartApi.add({
                productId: g.productId,
                color: g.color,
                variant: g.variant,
                quantity: g.quantity,
              })
            } catch {
              // Skip invalid or out-of-stock guest item
            }
          }
          safeWriteStorage(GUEST_CART_KEY, [])
          setGuestItems([])
        }

        const res = await cartApi.get()
        if (!cancelled) applyServerCartResponse(res)
      } catch {
        // Keep graceful fallback state
      } finally {
        if (!cancelled) setCartLoading(false)
      }
    }

    syncGuestAndFetchCart()
    return () => {
      cancelled = true
    }
  }, [isAuthenticated, authLoading, applyServerCartResponse])

  const guestDetailedItems = useMemo(() => {
    return guestItems
      .map((entry) => {
        const product = products.find((p) => p.id === entry.productId)
        if (!product) return null
        return {
          ...entry,
          product,
          image: getProductPrimaryImage(product, entry.color),
          lineTotal: product.price * entry.quantity,
          lineOriginalTotal:
            (product.originalPrice || product.price) * entry.quantity,
        }
      })
      .filter(Boolean)
  }, [guestItems, products])

  const addToCart = async (product, options = {}) => {
    if (!product || product.stock <= 0) {
      showToast('This product is currently out of stock', 'error')
      return
    }
    const color = options.color || product.colors?.[0]?.name || 'Standard'
    const variant = options.variant || product.variants?.[0] || 'Standard'
    const qtyToAdd = Math.max(1, options.quantity || 1)
    const productCode = product.id

    if (isAuthenticated) {
      try {
        const res = await cartApi.add({
          productId: productCode,
          color,
          variant,
          quantity: qtyToAdd,
        })
        applyServerCartResponse(res)
        showToast(res.message || `Added ${product.name} to cart`, 'success')
      } catch (err) {
        showToast(err.message || 'Could not update cart', 'error')
      }
      return
    }

    const key = buildItemKey(productCode, color, variant)
    const existing = guestItems.find((i) => i.key === key)
    if (existing) {
      const nextQty = Math.min(product.stock, existing.quantity + qtyToAdd)
      if (nextQty === existing.quantity) {
        showToast(`Maximum available stock (${product.stock}) reached`, 'info')
        return
      }
      setGuestItems((prev) =>
        prev.map((i) => (i.key === key ? { ...i, quantity: nextQty } : i))
      )
      showToast(`Updated ${product.name} quantity to ${nextQty}`, 'success')
      return
    }

    const clampedQty = Math.min(product.stock, qtyToAdd)
    setGuestItems((prev) => [
      ...prev,
      { key, productId: productCode, color, variant, quantity: clampedQty },
    ])
    showToast(`Added ${product.name} to cart`, 'success')
  }

  const updateQuantity = async (key, nextQuantity) => {
    if (isAuthenticated) {
      try {
        const res = await cartApi.updateQty(key, nextQuantity)
        applyServerCartResponse(res)
      } catch (err) {
        showToast(err.message || 'Unable to update quantity', 'error')
      }
      return
    }

    setGuestItems((prev) =>
      prev.map((item) => {
        if (item.key !== key) return item
        const product = products.find((p) => p.id === item.productId)
        const maxStock = product?.stock || 99
        const safeQty = Math.max(1, Math.min(maxStock, nextQuantity))
        return { ...item, quantity: safeQty }
      })
    )
  }

  const removeFromCart = async (key) => {
    if (isAuthenticated) {
      try {
        const res = await cartApi.removeItem(key)
        applyServerCartResponse(res)
        showToast('Removed item from cart', 'info')
      } catch (err) {
        showToast(err.message || 'Unable to remove item', 'error')
      }
      return
    }
    setGuestItems((prev) => prev.filter((item) => item.key !== key))
    showToast('Removed item from cart', 'info')
  }

  const clearCart = async () => {
    if (isAuthenticated) {
      try {
        const res = await cartApi.clear()
        applyServerCartResponse(res)
      } catch {
        setServerCart((prev) =>
          prev
            ? {
                ...prev,
                items: [],
                totalItems: 0,
                subtotal: 0,
                couponDiscount: 0,
                appliedCoupon: null,
                shippingFee: 0,
                total: 0,
              }
            : null
        )
      }
      return
    }
    setGuestItems([])
    setGuestCoupon(null)
  }

  const guestSubtotal = useMemo(
    () => guestDetailedItems.reduce((sum, item) => sum + item.lineTotal, 0),
    [guestDetailedItems]
  )

  const guestOriginalSubtotal = useMemo(
    () =>
      guestDetailedItems.reduce((sum, item) => sum + item.lineOriginalTotal, 0),
    [guestDetailedItems]
  )

  const guestProductSavings = Math.max(0, guestOriginalSubtotal - guestSubtotal)

  const guestCouponDiscount = useMemo(() => {
    if (!guestCoupon || guestSubtotal === 0) return 0
    const coupon = DEMO_COUPONS[guestCoupon]
    if (!coupon || guestSubtotal < coupon.minOrder) return 0
    if (coupon.type === 'flat') return Math.min(guestSubtotal, coupon.value)
    const raw = Math.round((guestSubtotal * coupon.value) / 100)
    return coupon.maxDiscount ? Math.min(raw, coupon.maxDiscount) : raw
  }, [guestCoupon, guestSubtotal])

  const applyCoupon = async (codeInput) => {
    const clean = (codeInput || '').trim().toUpperCase()
    if (!clean) {
      return { ok: false, message: 'Enter a promo code' }
    }

    if (isAuthenticated) {
      try {
        await couponsApi.applyToCart(clean)
        const res = await cartApi.get()
        applyServerCartResponse(res)
        showToast(`Coupon ${clean} applied!`, 'success')
        return { ok: true, message: res.appliedCoupon?.label || 'Coupon applied' }
      } catch (err) {
        const msg = err.message || 'Invalid coupon code'
        showToast(msg, 'error')
        return { ok: false, message: msg }
      }
    }

    try {
      const res = await couponsApi.validate(clean, guestSubtotal)
      setGuestCoupon(res.coupon.code)
      showToast(`Coupon ${res.coupon.code} applied!`, 'success')
      return { ok: true, message: res.message }
    } catch (err) {
      const msg = err.message || 'Invalid coupon code'
      showToast(msg, 'error')
      return { ok: false, message: msg }
    }
  }

  const removeCoupon = async () => {
    if (isAuthenticated) {
      try {
        await couponsApi.removeFromCart()
        const res = await cartApi.get()
        applyServerCartResponse(res)
      } catch {
        // Ignore non-critical error
      }
      showToast('Coupon removed', 'info')
      return
    }
    setGuestCoupon(null)
    showToast('Coupon removed', 'info')
  }

  const guestPayableBeforeShipping = Math.max(
    0,
    guestSubtotal - guestCouponDiscount
  )
  const guestShippingFee =
    guestDetailedItems.length === 0
      ? 0
      : guestPayableBeforeShipping >= 999
        ? 0
        : 149

  const activeCart = isAuthenticated && serverCart
    ? serverCart
    : {
        items: guestDetailedItems,
        totalItems: guestDetailedItems.reduce((sum, i) => sum + i.quantity, 0),
        subtotal: guestSubtotal,
        productSavings: guestProductSavings,
        couponDiscount: guestCouponDiscount,
        appliedCoupon: guestCoupon,
        shippingFee: guestShippingFee,
        total: guestPayableBeforeShipping + guestShippingFee,
      }

  return (
    <CartContext.Provider
      value={{
        ...activeCart,
        cartLoading,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        applyCoupon,
        removeCoupon,
      }}
    >
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used within CartProvider')
  return ctx
}
