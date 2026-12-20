import { Navigate, Route, Routes } from "react-router-dom";
import AppLayout from "./components/layout/AppLayout";
import ProtectedRoute from "./components/common/ProtectedRoute";
import PortalProtectedRoute from "./components/common/PortalProtectedRoute";
import HomePage from "./pages/customer/HomePage";
import RestaurantsPage from "./pages/customer/RestaurantsPage";
import RestaurantDetailsPage from "./pages/customer/RestaurantDetailsPage";
import LoginPage from "./pages/auth/LoginPage";
import RegisterPage from "./pages/auth/RegisterPage";
import CartPage from "./pages/customer/CartPage";
import CheckoutPage from "./pages/customer/CheckoutPage";
import OrdersPage from "./pages/customer/OrdersPage";
import OrderTrackingPage from "./pages/customer/OrderTrackingPage";
import AiSuggestionPage from "./pages/customer/AiSuggestionPage";
import MysteryBoxPage from "./pages/customer/MysteryBoxPage";
import OffersPage from "./pages/customer/OffersPage";
import RestaurantDashboardPage from "./pages/restaurant/RestaurantDashboardPage";
import DeliveryDashboardPage from "./pages/delivery/DeliveryDashboardPage";
import AdminDashboardPage from "./pages/admin/AdminDashboardPage";
import ProfilePage from "./pages/customer/ProfilePage";
import FavouritesPage from "./pages/customer/FavouritesPage";
import PortalLoginPage from "./pages/portal/PortalLoginPage";
import PortalRegisterPage from "./pages/portal/PortalRegisterPage";
import PortalDashboardPage from "./pages/portal/PortalDashboardPage";
import PortalAnalyticsPage from "./pages/portal/PortalAnalyticsPage";
import PortalOrdersPage from "./pages/portal/PortalOrdersPage";
import PortalMenuPage from "./pages/portal/PortalMenuPage";
import PortalProfilePage from "./pages/portal/PortalProfilePage";

function App() {
  return (
    <AppLayout>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route
          path="/home"
          element={
            <ProtectedRoute roles={["user"]}>
              <HomePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/restaurants"
          element={
            <ProtectedRoute roles={["user"]}>
              <RestaurantsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/restaurants/:id"
          element={
            <ProtectedRoute roles={["user"]}>
              <RestaurantDetailsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/offers"
          element={
            <ProtectedRoute roles={["user"]}>
              <OffersPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/cart"
          element={
            <ProtectedRoute roles={["user"]}>
              <CartPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/checkout/:orderId"
          element={
            <ProtectedRoute roles={["user"]}>
              <CheckoutPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/orders"
          element={
            <ProtectedRoute roles={["user"]}>
              <OrdersPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/orders/:orderId"
          element={
            <ProtectedRoute roles={["user"]}>
              <OrderTrackingPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/ai"
          element={
            <ProtectedRoute roles={["user"]}>
              <AiSuggestionPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/mystery-box"
          element={
            <ProtectedRoute roles={["user"]}>
              <MysteryBoxPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute roles={["user"]}>
              <ProfilePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/favourites"
          element={
            <ProtectedRoute roles={["user"]}>
              <FavouritesPage />
            </ProtectedRoute>
          }
        />
        <Route path="/restaurant" element={<Navigate to="/login" replace />} />
        <Route path="/restaurant/login" element={<Navigate to="/login" replace />} />
        <Route
          path="/restaurant/dashboard"
          element={
            <ProtectedRoute roles={["restaurant", "restaurantOwner"]}>
              <RestaurantDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/delivery/dashboard"
          element={
            <ProtectedRoute roles={["delivery"]}>
              <DeliveryDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute roles={["admin"]}>
              <AdminDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route path="/portal/login" element={<PortalLoginPage />} />
        <Route path="/portal/register" element={<ProtectedRoute roles={["admin"]}><PortalRegisterPage /></ProtectedRoute>} />
        <Route
          path="/portal/dashboard"
          element={
            <PortalProtectedRoute>
              <PortalDashboardPage />
            </PortalProtectedRoute>
          }
        />
        <Route
          path="/portal/analytics"
          element={
            <PortalProtectedRoute>
              <PortalAnalyticsPage />
            </PortalProtectedRoute>
          }
        />
        <Route
          path="/portal/orders"
          element={
            <PortalProtectedRoute>
              <PortalOrdersPage />
            </PortalProtectedRoute>
          }
        />
        <Route
          path="/portal/menu"
          element={
            <PortalProtectedRoute>
              <PortalMenuPage />
            </PortalProtectedRoute>
          }
        />
        <Route
          path="/portal/profile"
          element={
            <PortalProtectedRoute>
              <PortalProfilePage />
            </PortalProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppLayout>
  );
}

export default App;
