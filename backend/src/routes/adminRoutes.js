import { onlyFields } from "../middleware/validateRequest.js";
import { Router } from "express";
import { auth, authorize } from "../middleware/auth.js";
import {
  listEvents, suspendCustomer, signOutCustomer, pauseListing, setPortal, setAvailability, markFeedback, processOrder,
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

router.get("/activity", listEvents);
router.patch("/users/:id", onlyFields("suspended"), suspendCustomer);
router.post("/users/:id/sign-out", onlyFields(), signOutCustomer);
router.patch("/restaurants/:id/listing", onlyFields("listingPaused"), pauseListing);
router.patch("/restaurants/:id/access", onlyFields("portalAccessEnabled"), setPortal);
router.post("/restaurants/:id/credentials", onlyFields("reset"), generateRestaurantPortalCredentials);
router.patch("/delivery-partners/:id", onlyFields("isAvailable"), setAvailability);
router.patch("/feedback/:id", onlyFields("reviewed"), markFeedback);
router.patch("/orders/:id", onlyFields("status"), processOrder);

export default router;
