import { useEffect } from 'react'
import { BrowserRouter, Routes, Route, useLocation, Link } from 'react-router-dom'
import { ToastProvider } from './context/ToastContext'
import { ProductProvider } from './context/ProductContext'
import { CartProvider } from './context/CartContext'
import { WishlistProvider } from './context/WishlistContext'
import { CompareProvider } from './context/CompareContext'
import { AuthProvider } from './context/AuthContext'

import MainLayout from './components/layout/MainLayout'
import Home from './pages/Home'
import Shop from './pages/Shop'
import Category from './pages/Category'
import ProductDetails from './pages/ProductDetails'
import Compare from './pages/Compare'
import Wishlist from './pages/Wishlist'
import Cart from './pages/Cart'
import Checkout from './pages/Checkout'
import OrderSuccess from './pages/OrderSuccess'
import Account from './pages/Account'
import OrderTracking from './pages/OrderTracking'
import Login from './pages/Login'
import Register from './pages/Register'
import About from './pages/About'
import Contact from './pages/Contact'
import FAQ from './pages/FAQ'
import PolicyPage from './pages/PolicyPage'

import AdminLayout from './admin/AdminLayout'
import AdminLogin from './admin/pages/AdminLogin'
import AdminRegister from './admin/pages/AdminRegister'
import AdminUnauthorized from './admin/pages/AdminUnauthorized'
import AdminOverview from './admin/pages/AdminOverview'
import AdminProducts from './admin/pages/AdminProducts'
import AdminProductForm from './admin/pages/AdminProductForm'
import AdminOrders from './admin/pages/AdminOrders'
import AdminOrderDetails from './admin/pages/AdminOrderDetails'
import AdminInventory from './admin/pages/AdminInventory'
import AdminBanners from './admin/pages/AdminBanners'
import AdminCoupons from './admin/pages/AdminCoupons'
import AdminSupport from './admin/pages/AdminSupport'
import {
  AdminCategories,
  AdminBrands,
  AdminCustomers,
  AdminReviews,
  AdminSettings,
} from './admin/pages/AdminSections'
import {
  AdminGuestOnlyRoute,
  AdminProtectedRoute,
  CustomerProtectedRoute,
  GuestOnlyRoute,
} from './components/auth/ProtectedRoutes'

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname])
  return null
}

function NotFoundPage() {
  return (
    <div className="min-h-[65vh] flex flex-col items-center justify-center px-4 text-center bg-[#F5F7FA]">
      <span className="text-xs font-bold uppercase tracking-widest text-[#2563EB] mb-2">
        404 Error
      </span>
      <h1 className="text-3xl font-extrabold text-[#101828]">Page Not Found</h1>
      <p className="mt-2 text-sm text-[#667085] max-w-md">
        The page you are looking for doesn&rsquo;t exist or has been moved.
      </p>
      <Link
        to="/"
        className="mt-6 rounded-xl bg-[#2563EB] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
      >
        Back to NEXORA Home
      </Link>
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <ToastProvider>
        <ProductProvider>
          <AuthProvider>
            <CartProvider>
              <WishlistProvider>
                <CompareProvider>
                  <Routes>
                    {/* Storefront Routes */}
                    <Route path="/" element={<MainLayout />}>
                      <Route index element={<Home />} />
                      <Route path="shop" element={<Shop />} />
                      <Route path="category/:slug" element={<Category />} />
                      <Route path="product/:id" element={<ProductDetails />} />
                      <Route path="compare" element={<Compare />} />
                      <Route path="wishlist" element={<Wishlist />} />
                      <Route path="cart" element={<Cart />} />
                      <Route
                        path="checkout"
                        element={
                          <CustomerProtectedRoute>
                            <Checkout />
                          </CustomerProtectedRoute>
                        }
                      />
                      <Route
                        path="order-success/:orderId"
                        element={
                          <CustomerProtectedRoute>
                            <OrderSuccess />
                          </CustomerProtectedRoute>
                        }
                      />
                      <Route
                        path="account"
                        element={
                          <CustomerProtectedRoute>
                            <Account key="account" initialTab="overview" />
                          </CustomerProtectedRoute>
                        }
                      />
                      <Route
                        path="orders"
                        element={
                          <CustomerProtectedRoute>
                            <Account key="orders" initialTab="orders" />
                          </CustomerProtectedRoute>
                        }
                      />
                      <Route path="track-order" element={<OrderTracking />} />
                      <Route path="track-order/:orderId" element={<OrderTracking />} />
                      <Route
                        path="login"
                        element={
                          <GuestOnlyRoute>
                            <Login />
                          </GuestOnlyRoute>
                        }
                      />
                      <Route
                        path="register"
                        element={
                          <GuestOnlyRoute>
                            <Register />
                          </GuestOnlyRoute>
                        }
                      />
                      <Route path="about" element={<About />} />
                      <Route path="contact" element={<Contact />} />
                      <Route path="faq" element={<FAQ />} />
                      <Route path="privacy-policy" element={<PolicyPage type="privacy" />} />
                      <Route path="terms" element={<PolicyPage type="terms" />} />
                      <Route path="*" element={<NotFoundPage />} />
                    </Route>

                    {/* Separate Admin Authentication Routes */}
                    <Route
                      path="/admin/login"
                      element={
                        <AdminGuestOnlyRoute>
                          <AdminLogin />
                        </AdminGuestOnlyRoute>
                      }
                    />
                    <Route
                      path="/admin/register"
                      element={
                        <AdminGuestOnlyRoute>
                          <AdminRegister />
                        </AdminGuestOnlyRoute>
                      }
                    />
                    <Route path="/admin/unauthorized" element={<AdminUnauthorized />} />

                    {/* Protected Admin Dashboard Routes */}
                    <Route
                      path="/admin"
                      element={
                        <AdminProtectedRoute>
                          <AdminLayout />
                        </AdminProtectedRoute>
                      }
                    >
                      <Route index element={<AdminOverview />} />
                      <Route path="dashboard" element={<AdminOverview />} />
                      <Route path="products" element={<AdminProducts />} />
                      <Route path="products/new" element={<AdminProductForm />} />
                      <Route path="products/:id/edit" element={<AdminProductForm />} />
                      <Route path="orders" element={<AdminOrders />} />
                      <Route path="orders/:orderId" element={<AdminOrderDetails />} />
                      <Route path="categories" element={<AdminCategories />} />
                      <Route path="brands" element={<AdminBrands />} />
                      <Route path="customers" element={<AdminCustomers />} />
                      <Route path="inventory" element={<AdminInventory />} />
                      <Route path="banners" element={<AdminBanners />} />
                      <Route path="reviews" element={<AdminReviews />} />
                      <Route path="support" element={<AdminSupport />} />
                      <Route path="coupons" element={<AdminCoupons />} />
                      <Route path="settings" element={<AdminSettings />} />
                    </Route>
                  </Routes>
                </CompareProvider>
              </WishlistProvider>
            </CartProvider>
          </AuthProvider>
        </ProductProvider>
      </ToastProvider>
    </BrowserRouter>
  )
}
