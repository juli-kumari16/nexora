/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { useToast } from './ToastContext'
import {
  adminApi,
  authApi,
  normalizeOrder,
  ordersApi,
} from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const { showToast } = useToast()

  // Isolated Customer Session State
  const [user, setUser] = useState(null)
  const [orders, setOrders] = useState([])
  const [addresses, setAddresses] = useState([])
  const [authLoading, setAuthLoading] = useState(true)

  // Isolated Admin Session State
  const [adminUser, setAdminUser] = useState(null)
  const [adminOrders, setAdminOrders] = useState([])
  const [adminAuthLoading, setAdminAuthLoading] = useState(true)

  const loadCustomerOrders = useCallback(async (customer) => {
    if (!customer) {
      setOrders([])
      return
    }
    try {
      const res = await ordersApi.getMyOrders()
      setOrders((res.orders || []).map(normalizeOrder))
    } catch {
      setOrders([])
    }
  }, [])

  const loadAdminOrders = useCallback(async (admin) => {
    if (!admin || admin.role !== 'admin') {
      setAdminOrders([])
      return
    }
    try {
      const res = await adminApi.getOrders()
      setAdminOrders((res.orders || []).map(normalizeOrder))
    } catch {
      setAdminOrders([])
    }
  }, [])

  const restoreSessions = useCallback(async () => {
    const restoreCustomer = authApi
      .getMe()
      .then(async (res) => {
        if (res.user?.role === 'customer') {
          setUser(res.user)
          setAddresses(res.addresses || [])
          await loadCustomerOrders(res.user)
        } else {
          setUser(null)
          setAddresses([])
          setOrders([])
        }
      })
      .catch(() => {
        setUser(null)
        setAddresses([])
        setOrders([])
      })
      .finally(() => setAuthLoading(false))

    const restoreAdmin = authApi
      .getAdminMe()
      .then(async (res) => {
        if (res.user?.role === 'admin') {
          setAdminUser(res.user)
          await loadAdminOrders(res.user)
        } else {
          setAdminUser(null)
          setAdminOrders([])
        }
      })
      .catch(() => {
        setAdminUser(null)
        setAdminOrders([])
      })
      .finally(() => setAdminAuthLoading(false))

    await Promise.all([restoreCustomer, restoreAdmin])
  }, [loadCustomerOrders, loadAdminOrders])

  useEffect(() => {
    Promise.resolve().then(() => restoreSessions())
  }, [restoreSessions])

  // --- Customer Auth Actions ---
  const login = async ({ email, password }) => {
    const res = await authApi.login({ email, password })
    setUser(res.user)
    try {
      const meRes = await authApi.getMe()
      setAddresses(meRes.addresses || [])
    } catch {
      setAddresses([])
    }
    await loadCustomerOrders(res.user)
    showToast(`Welcome back, ${res.user.name}!`, 'success')
    return res.user
  }

  const register = async ({ name, email, password, confirmPassword, phone = '' }) => {
    const res = await authApi.register({ name, email, password, confirmPassword, phone })
    setUser(res.user)
    setAddresses([])
    setOrders([])
    showToast(`Account created for ${res.user.name}!`, 'success')
    return res.user
  }

  const logout = async () => {
    try {
      await authApi.logout()
    } catch {
      // Clear local customer state even if offline
    }
    setUser(null)
    setAddresses([])
    setOrders([])
    showToast('Signed out of your NEXORA account', 'info')
  }

  const updateProfile = async (updates) => {
    try {
      const res = await authApi.updateProfile(updates)
      setUser(res.user)
      showToast('Profile details saved', 'success')
      return res.user
    } catch (err) {
      showToast(err.message || 'Failed to update profile', 'error')
      throw err
    }
  }

  const changePassword = async ({ currentPassword, newPassword }) => {
    try {
      const res = await authApi.changePassword({ currentPassword, newPassword })
      showToast(res.message || 'Password updated successfully', 'success')
      return res
    } catch (err) {
      showToast(err.message || 'Failed to change password', 'error')
      throw err
    }
  }

  const addAddress = async (addr) => {
    try {
      const res = await authApi.addAddress(addr)
      const listRes = await authApi.getAddresses()
      setAddresses(listRes.addresses || [])
      showToast('Shipping address saved', 'success')
      return res.address
    } catch (err) {
      showToast(err.message || 'Failed to save shipping address', 'error')
      throw err
    }
  }

  const deleteAddress = async (id) => {
    try {
      await authApi.deleteAddress(id)
      const listRes = await authApi.getAddresses()
      setAddresses(listRes.addresses || [])
      showToast('Address removed', 'info')
    } catch (err) {
      showToast(err.message || 'Failed to remove address', 'error')
      throw err
    }
  }

  const setDefaultAddress = async (id) => {
    try {
      await authApi.setDefaultAddress(id)
      const listRes = await authApi.getAddresses()
      setAddresses(listRes.addresses || [])
      showToast('Default delivery address updated', 'success')
    } catch (err) {
      showToast(err.message || 'Failed to update default address', 'error')
      throw err
    }
  }

  const placeOrder = async ({
    customerName,
    email,
    phone,
    address,
    paymentMethod,
    upiId,
    items,
    couponCode,
  }) => {
    const res = await ordersApi.create({
      customerName,
      email,
      phone,
      address,
      paymentMethod,
      ...(upiId ? { upiId } : {}),
      couponCode,
      items: (items || []).map((item) => ({
        productId: item.productId || item.product?.id,
        color: item.color,
        variant: item.variant,
        quantity: item.quantity,
      })),
    })
    const created = normalizeOrder(res.order)
    setOrders((prev) => [created, ...prev])
    try {
      const addrRes = await authApi.getAddresses()
      setAddresses(addrRes.addresses || [])
    } catch {
      // Non-blocking address sync
    }
    showToast(`Order ${created.id} placed successfully!`, 'success')
    return created
  }

  const cancelOrder = async (orderId, reason) => {
    try {
      const res = await ordersApi.cancel(orderId, reason)
      const updated = normalizeOrder(res.order)
      setOrders((prev) =>
        prev.map((o) => (o.id === updated.id ? updated : o))
      )
      showToast(`Order ${updated.id} cancelled`, 'info')
      return updated
    } catch (err) {
      showToast(err.message || 'Unable to cancel order', 'error')
      throw err
    }
  }

  const trackOrder = useCallback(async (orderId) => {
    const res = await ordersApi.track(orderId)
    return normalizeOrder(res.order)
  }, [])

  const getOrderById = useCallback(
    (orderId) => orders.find((o) => o.id?.toLowerCase() === orderId?.toLowerCase()),
    [orders]
  )

  const refreshOrders = useCallback(() => loadCustomerOrders(user), [loadCustomerOrders, user])

  const recordVerifiedOrder = useCallback(async (rawOrder) => {
    const normalized = normalizeOrder(rawOrder)
    if (normalized?.id) {
      setOrders((prev) => {
        const exists = prev.some((o) => o.id === normalized.id)
        return exists
          ? prev.map((o) => (o.id === normalized.id ? normalized : o))
          : [normalized, ...prev]
      })
    }
    try {
      const addrRes = await authApi.getAddresses()
      setAddresses(addrRes.addresses || [])
    } catch {
      // Non-blocking address sync
    }
    return normalized
  }, [])

  // --- Separate Admin Auth Actions ---
  const adminRegister = async ({
    name,
    email,
    phone,
    password,
    confirmPassword,
    adminKey,
  }) => {
    const res = await authApi.adminRegister({
      name,
      email,
      phone,
      password,
      confirmPassword,
      adminKey,
    })
    setAdminUser(res.user)
    await loadAdminOrders(res.user)
    showToast(`Admin account created for ${res.user.name}`, 'success')
    return res.user
  }

  const adminLogin = async ({ email, password }) => {
    const res = await authApi.adminLogin({ email, password })
    setAdminUser(res.user)
    await loadAdminOrders(res.user)
    showToast(`Signed in to Admin Console as ${res.user.name}`, 'success')
    return res.user
  }

  const adminLogout = async () => {
    try {
      await authApi.adminLogout()
    } catch {
      // Clear local admin state even if offline
    }
    setAdminUser(null)
    setAdminOrders([])
    showToast('Signed out of Admin Console', 'info')
  }

  const updateOrderStatus = async (orderId, nextStatus) => {
    try {
      const res = await adminApi.updateOrderStatus(orderId, { status: nextStatus })
      const updated = normalizeOrder(res.order)
      setAdminOrders((prev) =>
        prev.map((o) => (o.id === updated.id ? updated : o))
      )
      showToast(`Order ${updated.id} updated to ${nextStatus}`, 'success')
      return updated
    } catch (err) {
      showToast(err.message || 'Failed to update order status', 'error')
      throw err
    }
  }

  const getAdminOrderById = (orderId) =>
    adminOrders.find((o) => o.id?.toLowerCase() === orderId?.toLowerCase())

  return (
    <AuthContext.Provider
      value={{
        // Customer session
        user,
        isAuthenticated: Boolean(user),
        authLoading,
        orders,
        addresses,
        login,
        register,
        logout,
        updateProfile,
        changePassword,
        addAddress,
        deleteAddress,
        setDefaultAddress,
        placeOrder,
        cancelOrder,
        trackOrder,
        getOrderById,
        refreshOrders,
        recordVerifiedOrder,

        // Isolated Admin session
        adminUser,
        isAdminAuthenticated: Boolean(adminUser && adminUser.role === 'admin'),
        adminAuthLoading,
        adminOrders,
        adminRegister,
        adminLogin,
        adminLogout,
        updateOrderStatus,
        getAdminOrderById,
        refreshAdminOrders: () => loadAdminOrders(adminUser),
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
