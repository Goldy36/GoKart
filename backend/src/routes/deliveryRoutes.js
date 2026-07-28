import { Router } from "express";
import { auth, authorize } from "../middleware/auth.js";
import {
  acceptDeliveryOrder,
  getDeliveryDashboard,
  updateDeliveryStatus
} from "../controllers/deliveryController.js";

const router = Router();

router.use(auth, authorize("delivery"));
router.get("/dashboard", getDeliveryDashboard);
router.patch("/orders/:orderId/accept", acceptDeliveryOrder);
router.patch("/orders/:orderId/status", updateDeliveryStatus);

export default router;

