import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { CartProvider } from './context/CartContext'
import { StoreLayout } from './components/store/StoreLayout'
import { AdminLayout } from './components/admin/AdminLayout'
import { RoleGate } from './components/RoleGate'
import { HomePage } from './pages/store/HomePage'
import { ShopPage } from './pages/store/ShopPage'
import { ProductDetailPage } from './pages/store/ProductDetailPage'
import { CartPage } from './pages/store/CartPage'
import { CheckoutPage } from './pages/store/CheckoutPage'
import { OrderSuccessPage } from './pages/store/OrderSuccessPage'
import { AccountLoginPage } from './pages/store/AccountLoginPage'
import { AccountRegisterPage } from './pages/store/AccountRegisterPage'
import { TermsPage } from './pages/store/TermsPage'
import { PrivacyPage } from './pages/store/PrivacyPage'
import { ShippingReturnsPage } from './pages/store/ShippingReturnsPage'
import { AdminLoginPage } from './pages/admin/AdminLoginPage'
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage'
import { AdminProductsPage } from './pages/admin/AdminProductsPage'
import { AdminOrdersPage } from './pages/admin/AdminOrdersPage'
import { AdminBannersPage } from './pages/admin/AdminBannersPage'
import { AdminAssistantPage } from './pages/admin/AdminAssistantPage'
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage'
import { SuperAdminPage } from './pages/super/SuperAdminPage'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <Routes>
            <Route element={<StoreLayout />}>
              <Route index element={<HomePage />} />
              <Route path="shop" element={<ShopPage />} />
              <Route path="shop/:id" element={<ProductDetailPage />} />
              <Route path="cart" element={<CartPage />} />
              <Route path="checkout" element={<CheckoutPage />} />
              <Route path="order-success" element={<OrderSuccessPage />} />
              <Route path="account/login" element={<AccountLoginPage />} />
              <Route path="account/register" element={<AccountRegisterPage />} />
              <Route path="terms" element={<TermsPage />} />
              <Route path="privacy" element={<PrivacyPage />} />
              <Route path="shipping-returns" element={<ShippingReturnsPage />} />
            </Route>

            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route
              path="/admin"
              element={
                <RoleGate role="admin">
                  <AdminLayout />
                </RoleGate>
              }
            >
              <Route index element={<AdminDashboardPage />} />
              <Route path="assistant" element={<AdminAssistantPage />} />
              <Route path="products" element={<AdminProductsPage />} />
              <Route path="orders" element={<AdminOrdersPage />} />
              <Route path="banners" element={<AdminBannersPage />} />
              <Route path="settings" element={<AdminSettingsPage />} />
            </Route>

            <Route
              path="/super"
              element={
                <RoleGate role="super_admin">
                  <SuperAdminPage />
                </RoleGate>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}