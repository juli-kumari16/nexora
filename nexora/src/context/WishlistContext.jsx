/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useState } from 'react'
import { useAuth } from './AuthContext'
import { useToast } from './ToastContext'
import { wishlistApi } from '../services/api'

const WishlistContext = createContext(null)
const STORAGE_KEY = 'nexora_wishlist_v1'

export function WishlistProvider({ children }) {
  const { isAuthenticated, authLoading } = useAuth()
  const { showToast } = useToast()

  const [wishlistIds, setWishlistIds] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      return saved ? JSON.parse(saved) : ['nx-phone-01', 'nx-audio-01']
    } catch {
      return []
    }
  })

  useEffect(() => {
    if (!isAuthenticated) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(wishlistIds))
      } catch {
        // Ignore storage quota errors
      }
    }
  }, [wishlistIds, isAuthenticated])

  useEffect(() => {
    if (authLoading || !isAuthenticated) return
    let cancelled = false
    const loadWishlist = async () => {
      try {
        const res = await wishlistApi.get()
        if (!cancelled && Array.isArray(res.productIds)) {
          setWishlistIds(res.productIds)
        }
      } catch {
        // Keep local fallback
      }
    }
    loadWishlist()
    return () => {
      cancelled = true
    }
  }, [isAuthenticated, authLoading])

  const isInWishlist = (productId) => wishlistIds.includes(productId)

  const toggleWishlist = async (productId, productName) => {
    const exists = wishlistIds.includes(productId)

    if (isAuthenticated) {
      try {
        const res = exists
          ? await wishlistApi.remove(productId)
          : await wishlistApi.add(productId)
        setWishlistIds(res.productIds || [])
        showToast(
          exists
            ? productName
              ? `Removed ${productName} from wishlist`
              : 'Removed from wishlist'
            : productName
              ? `Saved ${productName} to wishlist`
              : 'Added to wishlist',
          exists ? 'info' : 'success'
        )
      } catch (err) {
        showToast(err.message || 'Failed to update wishlist', 'error')
      }
      return
    }

    if (exists) {
      setWishlistIds((prev) => prev.filter((id) => id !== productId))
      showToast(
        productName
          ? `Removed ${productName} from wishlist`
          : 'Removed from wishlist',
        'info'
      )
      return
    }
    setWishlistIds((prev) =>
      prev.includes(productId) ? prev : [productId, ...prev]
    )
    showToast(
      productName ? `Saved ${productName} to wishlist` : 'Added to wishlist',
      'success'
    )
  }

  const removeFromWishlist = async (productId) => {
    if (isAuthenticated) {
      try {
        const res = await wishlistApi.remove(productId)
        setWishlistIds(res.productIds || [])
        showToast('Removed item from wishlist', 'info')
      } catch (err) {
        showToast(err.message || 'Failed to remove item', 'error')
      }
      return
    }
    setWishlistIds((prev) => prev.filter((id) => id !== productId))
    showToast('Removed item from wishlist', 'info')
  }

  const clearWishlist = async () => {
    if (isAuthenticated) {
      try {
        await wishlistApi.clear()
        setWishlistIds([])
        showToast('Wishlist cleared', 'info')
      } catch (err) {
        showToast(err.message || 'Failed to clear wishlist', 'error')
      }
      return
    }
    setWishlistIds([])
    showToast('Wishlist cleared', 'info')
  }

  return (
    <WishlistContext.Provider
      value={{
        wishlistIds,
        wishlistCount: wishlistIds.length,
        isInWishlist,
        toggleWishlist,
        removeFromWishlist,
        clearWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  )
}

export function useWishlist() {
  const ctx = useContext(WishlistContext)
  if (!ctx) throw new Error('useWishlist must be used within WishlistProvider')
  return ctx
}
