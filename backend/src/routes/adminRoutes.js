import { Router } from "express";
import { auth, authorize } from "../middleware/auth.js";
import {
  getAdminDashboard,
  generateRestaurantPortalCredentials,
  listFeedback,
  listDeliveryPartners,
  listOrders,
  listRestaurants,
  listUsers
} from "../controllers/adminController.js";

const router = Router();

router.use(auth, authorize("admin"));
router.get("/dashboard", getAdminDashboard);
router.get("/users", listUsers);
router.get("/restaurants", listRestaurants);
router.get("/delivery-partners", listDeliveryPartners);
router.get("/orders", listOrders);
router.get("/feedback", listFeedback);
router.post("/restaurants/generate-portal-credentials", generateRestaurantPortalCredentials);

export default router;
