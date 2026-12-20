import { onlyFields } from "../middleware/validateRequest.js";
import { Router } from "express";
import { auth, authorize } from "../middleware/auth.js";
import { processDummyPayment } from "../controllers/paymentController.js";

const router = Router();

router.use(auth, authorize("user"));
router.post("/dummy-pay", onlyFields("orderId", "method", "upiId", "cardNumber", "expiry", "cvv"), processDummyPayment);

export default router;

