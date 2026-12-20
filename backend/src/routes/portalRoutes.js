import { auth, authorize } from "../middleware/auth.js";
import { Router } from "express";
import { portalAuth, checkPermission } from "../middleware/portalAuth.js";
import {
  registerRestaurantOwner,
  loginRestaurantOwner,
  logoutRestaurantOwner,
  getOwnerProfile,
  updateOwnerProfile,
  changePassword
} from "../controllers/ownerAuthController.js";
import {
  getDashboard,
  getDailySalesAnalytics,
  getWeeklySalesAnalytics,
  getMonthlySalesAnalytics,
  getTopSellingItems,
  getPeakOrderTimes,
  getOrders,
  updateOrderStatus,
  getMenuItems,
  addMenuItem,
  updateMenuItem,
  deleteMenuItem,
  toggleItemAvailability
} from "../controllers/ownerPortalController.js";

const router = Router();

// Only administrators can attach an account to a restaurant.
router.post("/register", auth, authorize("admin"), registerRestaurantOwner);
router.post("/login", loginRestaurantOwner);


// Protected routes
router.use(portalAuth);
router.get("/profile", getOwnerProfile);
router.put("/profile", checkPermission("canUpdateProfile"), updateOwnerProfile);
router.post("/change-password", changePassword);
router.post("/logout", logoutRestaurantOwner);

// Dashboard and analytics routes
router.get("/dashboard", checkPermission("canViewAnalytics"), getDashboard);
router.get("/analytics/daily", checkPermission("canViewAnalytics"), getDailySalesAnalytics);
router.get("/analytics/weekly", checkPermission("canViewAnalytics"), getWeeklySalesAnalytics);
router.get("/analytics/monthly", checkPermission("canViewAnalytics"), getMonthlySalesAnalytics);
router.get("/analytics/top-items", checkPermission("canViewAnalytics"), getTopSellingItems);
router.get("/analytics/peak-times", checkPermission("canViewAnalytics"), getPeakOrderTimes);

// Order management routes
router.get("/orders", checkPermission("canManageOrders"), getOrders);
router.put("/orders/:orderId/status", checkPermission("canManageOrders"), updateOrderStatus);

// Menu management routes
router.get("/menu", checkPermission("canManageMenu"), getMenuItems);
router.post("/menu", checkPermission("canManageMenu"), addMenuItem);
router.put("/menu/:itemId", checkPermission("canManageMenu"), updateMenuItem);
router.delete("/menu/:itemId", checkPermission("canManageMenu"), deleteMenuItem);
router.patch("/menu/:itemId/availability", checkPermission("canManageMenu"), toggleItemAvailability);

export default router;
