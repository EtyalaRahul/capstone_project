import { Routes, Route } from 'react-router-dom'
import MainLayout from '../components/layout/MainLayout.jsx'
import Home from '../pages/public/Home.jsx'
import Login from '../pages/auth/Login.jsx'
import Register from '../pages/auth/Register.jsx'
import ForgotPassword from '../pages/auth/ForgotPassword.jsx'
import ResetPassword from '../pages/auth/ResetPassword.jsx'
import AccountSecurity from '../pages/account/AccountSecurity.jsx'
import Notifications from '../pages/account/Notifications.jsx'
import CustomerDashboard from '../pages/public/CustomerDashboard.jsx'
import RestaurantDashboard from '../pages/public/RestaurantDashboard.jsx'
import DeliveryDashboard from '../pages/public/DeliveryDashboard.jsx'
import AdminDashboard from '../pages/public/AdminDashboard.jsx'
import Restaurants from '../pages/customer/Restaurants.jsx'
import RestaurantDetails from '../pages/customer/RestaurantDetails.jsx'
import FoodSearch from '../pages/customer/FoodSearch.jsx'
import CartPage from '../pages/customer/CartPage.jsx'
import CheckoutPage from '../pages/customer/CheckoutPage.jsx'
import OrdersPage from '../pages/customer/OrdersPage.jsx'
import OrderDetailsPage from '../pages/customer/OrderDetailsPage.jsx'
import CustomerProfile from '../pages/customer/Profile.jsx'
import RefundsPage from '../pages/customer/RefundsPage.jsx'
import RestaurantOwnerDashboard from '../pages/restaurant/Dashboard.jsx'
import RestaurantProfile from '../pages/restaurant/Profile.jsx'
import RestaurantMenuManager from '../pages/restaurant/MenuManager.jsx'
import RestaurantOrders from '../pages/restaurant/Orders.jsx'
import DeliveryPartnerDashboard from '../pages/delivery/Dashboard.jsx'
import DeliveryPartnerProfile from '../pages/delivery/Profile.jsx'
import DeliveryPartnerOrders from '../pages/delivery/Orders.jsx'
import AdminAppDashboard from '../pages/admin/Dashboard.jsx'
import AdminUsers from '../pages/admin/Users.jsx'
import AdminRestaurants from '../pages/admin/Restaurants.jsx'
import AdminDeliveryPartners from '../pages/admin/DeliveryPartners.jsx'
import AdminOrders from '../pages/admin/Orders.jsx'
import AdminTransactions from '../pages/admin/Transactions.jsx'
import AdminAuditLogs from '../pages/admin/AuditLogs.jsx'
import AdminRefundReview from '../pages/admin/RefundReview.jsx'
import RestaurantApplications from '../pages/team/RestaurantApplications.jsx'
import ProtectedRoute from './ProtectedRoute.jsx'
import RoleRoute from './RoleRoute.jsx'
import { ROLES } from '../constants/roles.js'

function AppRouter() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/restaurants" element={<Restaurants />} />
        <Route path="/restaurants/:restaurantId" element={<RestaurantDetails />} />
        <Route path="/food" element={<FoodSearch />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/account/security" element={<AccountSecurity />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route element={<RoleRoute allowedRoles={[ROLES.CUSTOMER]} />}>
            <Route path="/customer" element={<CustomerDashboard />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/orders" element={<OrdersPage />} />
            <Route path="/orders/:orderId" element={<OrderDetailsPage />} />
            <Route path="/profile" element={<CustomerProfile />} />
            <Route path="/refunds" element={<RefundsPage />} />
          </Route>

          <Route element={<RoleRoute allowedRoles={[ROLES.RESTAURANT_OWNER]} />}>
            <Route path="/restaurant" element={<RestaurantDashboard />} />
            <Route path="/restaurant/dashboard" element={<RestaurantOwnerDashboard />} />
            <Route path="/restaurant/profile" element={<RestaurantProfile />} />
            <Route path="/restaurant/menu" element={<RestaurantMenuManager />} />
            <Route path="/restaurant/orders" element={<RestaurantOrders />} />
          </Route>

          <Route element={<RoleRoute allowedRoles={[ROLES.DELIVERY_PARTNER]} />}>
            <Route path="/delivery" element={<DeliveryDashboard />} />
            <Route path="/delivery/dashboard" element={<DeliveryPartnerDashboard />} />
            <Route path="/delivery/profile" element={<DeliveryPartnerProfile />} />
            <Route path="/delivery/orders" element={<DeliveryPartnerOrders />} />
          </Route>

          <Route element={<RoleRoute allowedRoles={[ROLES.ADMIN]} />}>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/dashboard" element={<AdminAppDashboard />} />
            <Route path="/admin/users" element={<AdminUsers />} />
            <Route path="/admin/restaurants" element={<AdminRestaurants />} />
            <Route path="/admin/delivery-partners" element={<AdminDeliveryPartners />} />
            <Route path="/admin/orders" element={<AdminOrders />} />
            <Route path="/admin/transactions" element={<AdminTransactions />} />
            <Route path="/admin/audit-logs" element={<AdminAuditLogs />} />
            <Route path="/admin/refunds" element={<AdminRefundReview />} />
          </Route>

          <Route element={<RoleRoute allowedRoles={[ROLES.FOODIE_HUB_TEAM]} />}>
            <Route path="/team/restaurants" element={<RestaurantApplications />} />
          </Route>
        </Route>
      </Route>
    </Routes>
  )
}

export default AppRouter
