/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { INITIAL_BANNERS, INITIAL_PRODUCTS, INITIAL_REVIEWS } from '../data/products'
import { CATEGORIES } from '../data/categories'
import { BRANDS } from '../data/brands'
import { useToast } from './ToastContext'
import { safeReadStorage, safeWriteStorage } from '../utils/storeHelpers'
import {
  adminApi,
  catalogApi,
  normalizeCategory,
  normalizeProduct,
  normalizeStoreConfig,
  productsApi,
  reviewsApi,
} from '../services/api'

const ProductContext = createContext(null)

const RECENTLY_VIEWED_KEY = 'nexora_recently_viewed_v2'

export function ProductProvider({ children }) {
  const { showToast } = useToast()

  const [products, setProducts] = useState(INITIAL_PRODUCTS)
  const [banners, setBanners] = useState(INITIAL_BANNERS)
  const [reviews, setReviews] = useState(INITIAL_REVIEWS)
  const [categories, setCategories] = useState(CATEGORIES)
  const [brands, setBrands] = useState(BRANDS)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [recentlyViewed, setRecentlyViewed] = useState(() =>
    safeReadStorage(RECENTLY_VIEWED_KEY, ['nx-phone-01', 'nx-lap-01', 'nx-audio-01'])
  )

  useEffect(() => {
    safeWriteStorage(RECENTLY_VIEWED_KEY, recentlyViewed)
  }, [recentlyViewed])

  const loadCatalog = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [prodRes, catRes, brandRes, revRes, cfgRes] = await Promise.all([
        productsApi.getAll('?limit=200'),
        catalogApi.getCategories(),
        catalogApi.getBrands(),
        reviewsApi.getAll(),
        catalogApi.getStoreConfig(),
      ])

      if (Array.isArray(prodRes.products) && prodRes.products.length > 0) {
        setProducts(prodRes.products.map(normalizeProduct))
      }
      if (Array.isArray(catRes.categories) && catRes.categories.length > 0) {
        setCategories(catRes.categories.map(normalizeCategory))
      }
      if (Array.isArray(brandRes.brands) && brandRes.brands.length > 0) {
        setBrands(brandRes.brands)
      }
      if (Array.isArray(revRes.reviews)) {
        setReviews(revRes.reviews)
      }
      if (cfgRes.config) {
        const normCfg = normalizeStoreConfig(cfgRes.config)
        setBanners({
          announcement: normCfg.announcement || INITIAL_BANNERS.announcement,
          heroSlides:
            normCfg.heroSlides?.length > 0
              ? normCfg.heroSlides
              : INITIAL_BANNERS.heroSlides,
          promoBanner:
            normCfg.promoBanner && Object.keys(normCfg.promoBanner).length > 0
              ? normCfg.promoBanner
              : INITIAL_BANNERS.promoBanner,
        })
      }
    } catch (err) {
      setError(err.message || 'Unable to sync catalog from backend')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    Promise.resolve().then(() => loadCatalog())
  }, [loadCatalog])

  const getProductById = (id) =>
    products.find((p) => p.id === id || p.mongoId === id || p.slug === id)

  const addProduct = async (productData) => {
    try {
      const res = await productsApi.create(productData)
      const created = normalizeProduct(res.product)
      setProducts((prev) => [created, ...prev])
      showToast(`Added "${created.name}" to catalog`, 'success')
      return created
    } catch (err) {
      showToast(err.message || 'Failed to add product', 'error')
      throw err
    }
  }

  const updateProduct = async (id, updates) => {
    try {
      const res = await productsApi.update(id, updates)
      const updated = normalizeProduct(res.product)
      setProducts((prev) =>
        prev.map((item) =>
          item.id === id || item.mongoId === id ? updated : item
        )
      )
      showToast('Product updated successfully', 'success')
      return updated
    } catch (err) {
      showToast(err.message || 'Failed to update product', 'error')
      throw err
    }
  }

  const deleteProduct = async (id) => {
    try {
      await productsApi.remove(id)
      setProducts((prev) =>
        prev.filter((item) => item.id !== id && item.mongoId !== id)
      )
      showToast('Product removed from catalog', 'info')
    } catch (err) {
      showToast(err.message || 'Failed to delete product', 'error')
      throw err
    }
  }

  const persistBanners = async (nextBanners, toastMessage) => {
    try {
      const res = await catalogApi.updateStoreConfig(nextBanners)
      const normCfg = normalizeStoreConfig(res.config)
      setBanners({
        announcement: normCfg.announcement,
        heroSlides: normCfg.heroSlides,
        promoBanner: normCfg.promoBanner,
      })
      if (toastMessage) showToast(toastMessage, 'success')
    } catch (err) {
      showToast(err.message || 'Failed to update storefront banners', 'error')
      throw err
    }
  }

  const updateAnnouncement = (text) =>
    persistBanners({ ...banners, announcement: text }, 'Announcement bar updated')

  const updateHeroSlide = (id, updates) => {
    const nextSlides = banners.heroSlides.map((slide) =>
      slide.id === id ? { ...slide, ...updates } : slide
    )
    return persistBanners(
      { ...banners, heroSlides: nextSlides },
      'Hero banner updated'
    )
  }

  const addHeroSlide = (slideData) => {
    const newSlide = {
      id: `hero-${Date.now().toString(36)}`,
      accentTheme: 'light',
      ...slideData,
    }
    return persistBanners(
      { ...banners, heroSlides: [...banners.heroSlides, newSlide] },
      'New promotional hero slide added'
    )
  }

  const deleteHeroSlide = (id) => {
    if (banners.heroSlides.length <= 1) {
      showToast('At least one hero slide is required', 'error')
      return
    }
    return persistBanners(
      { ...banners, heroSlides: banners.heroSlides.filter((s) => s.id !== id) },
      'Hero slide removed'
    )
  }

  const updatePromoBanner = (updates) =>
    persistBanners(
      { ...banners, promoBanner: { ...banners.promoBanner, ...updates } },
      'Promotional banner updated'
    )

  const addReview = async (review) => {
    try {
      const res = await reviewsApi.create({
        productId: review.productId,
        rating: review.rating,
        comment: review.comment,
        customerName: review.customerName,
      })
      setReviews((prev) => [res.review, ...prev])
      try {
        const prodRes = await productsApi.getById(review.productId)
        if (prodRes.product) {
          const updatedProd = normalizeProduct(prodRes.product)
          setProducts((prev) =>
            prev.map((p) => (p.id === updatedProd.id ? updatedProd : p))
          )
        }
      } catch {
        // Non-blocking rating refresh
      }
      showToast('Thank you! Your review has been published.', 'success')
      return res.review
    } catch (err) {
      showToast(err.message || 'Sign in to submit a verified review', 'error')
      throw err
    }
  }

  const deleteReview = async (id) => {
    try {
      await adminApi.deleteReview(id)
      setReviews((prev) => prev.filter((r) => r.id !== id))
      showToast('Review deleted', 'info')
    } catch (err) {
      showToast(err.message || 'Failed to delete review', 'error')
      throw err
    }
  }

  const trackRecentlyViewed = useCallback((productId) => {
    if (!productId) return
    setRecentlyViewed((prev) => {
      if (prev[0] === productId) return prev
      const next = [productId, ...prev.filter((id) => id !== productId)]
      return next.slice(0, 8)
    })
  }, [])

  const addCategory = async (cat) => {
    try {
      const res = await catalogApi.createCategory(cat)
      const created = normalizeCategory(res.category)
      setCategories((prev) => [...prev, created])
      showToast(`Category "${created.name}" created`, 'success')
      return created
    } catch (err) {
      showToast(err.message || 'Failed to create category', 'error')
      throw err
    }
  }

  const addBrand = async (brand) => {
    try {
      const res = await catalogApi.createBrand(brand)
      setBrands((prev) => [...prev, res.brand])
      showToast(`Brand "${res.brand.name}" added`, 'success')
      return res.brand
    } catch (err) {
      showToast(err.message || 'Failed to add brand', 'error')
      throw err
    }
  }

  const resetDemoCatalog = () => {
    loadCatalog()
    showToast('Catalog synced cleanly with MongoDB database', 'info')
  }

  return (
    <ProductContext.Provider
      value={{
        products,
        banners,
        reviews,
        recentlyViewed,
        categories,
        brands,
        loading,
        error,
        refreshCatalog: loadCatalog,
        getProductById,
        addProduct,
        updateProduct,
        deleteProduct,
        updateAnnouncement,
        updateHeroSlide,
        addHeroSlide,
        deleteHeroSlide,
        updatePromoBanner,
        addReview,
        deleteReview,
        trackRecentlyViewed,
        addCategory,
        addBrand,
        resetDemoCatalog,
      }}
    >
      {children}
    </ProductContext.Provider>
  )
}

export function useProducts() {
  const ctx = useContext(ProductContext)
  if (!ctx) throw new Error('useProducts must be used within ProductProvider')
  return ctx
}
