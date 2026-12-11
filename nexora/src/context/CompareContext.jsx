/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useState } from 'react'
import { useToast } from './ToastContext'

const CompareContext = createContext(null)
const STORAGE_KEY = 'nexora_compare_v1'
const MAX_COMPARE = 3

export function CompareProvider({ children }) {
  const { showToast } = useToast()
  const [compareIds, setCompareIds] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      return saved ? JSON.parse(saved) : ['nx-phone-01', 'nx-phone-02']
    } catch {
      return []
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(compareIds))
    } catch {
      // Ignore storage quota errors
    }
  }, [compareIds])

  const isInCompare = (productId) => compareIds.includes(productId)

  const addToCompare = (productId, productName) => {
    if (compareIds.includes(productId)) {
      showToast('Product is already in your comparison list', 'info')
      return false
    }
    if (compareIds.length >= MAX_COMPARE) {
      showToast(`You can compare up to ${MAX_COMPARE} products at a time`, 'error')
      return false
    }
    setCompareIds((prev) => [...prev, productId])
    showToast(
      productName ? `Added ${productName} to compare` : 'Added to compare',
      'success'
    )
    return true
  }

  const toggleCompare = (productId, productName) => {
    if (compareIds.includes(productId)) {
      setCompareIds((prev) => prev.filter((id) => id !== productId))
      showToast(
        productName ? `Removed ${productName} from compare` : 'Removed from compare',
        'info'
      )
      return
    }
    addToCompare(productId, productName)
  }

  const removeFromCompare = (productId) => {
    setCompareIds((prev) => prev.filter((id) => id !== productId))
    showToast('Removed product from comparison', 'info')
  }

  const clearCompare = () => {
    setCompareIds([])
    showToast('Comparison list cleared', 'info')
  }

  return (
    <CompareContext.Provider
      value={{
        compareIds,
        compareCount: compareIds.length,
        maxCompare: MAX_COMPARE,
        isInCompare,
        addToCompare,
        toggleCompare,
        removeFromCompare,
        clearCompare,
      }}
    >
      {children}
    </CompareContext.Provider>
  )
}

export function useCompare() {
  const ctx = useContext(CompareContext)
  if (!ctx) throw new Error('useCompare must be used within CompareContext')
  return ctx
}
