/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext } from 'react'
import { ToastContainer, toast } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'

const ToastContext = createContext(null)
const SINGLE_TOAST_ID = 'nexora-single-toast'

export function ToastProvider({ children }) {
  const showToast = useCallback((message, type = 'success') => {
    const toastType =
      type === 'error' || type === 'info' || type === 'warning' ? type : 'success'

    if (toast.isActive(SINGLE_TOAST_ID)) {
      toast.update(SINGLE_TOAST_ID, {
        render: message,
        type: toastType,
        autoClose: 3000,
        isLoading: false,
      })
      return
    }

    toast[toastType](message, {
      toastId: SINGLE_TOAST_ID,
      position: 'top-right',
      autoClose: 3000,
    })
  }, [])

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <ToastContainer
        position="top-right"
        autoClose={3000}
        limit={1}
        newestOnTop
        closeOnClick
        pauseOnFocusLoss={false}
        draggable
        pauseOnHover
        theme="light"
        className="!z-[9999]"
      />
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used within ToastProvider')
  return ctx
}
