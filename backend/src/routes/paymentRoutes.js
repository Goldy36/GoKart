import { Router } from "express";
import { auth, authorize } from "../middleware/auth.js";
import { processDummyPayment } from "../controllers/paymentController.js";

const router = Router();

router.use(auth, authorize("user"));
router.post("/dummy-pay", processDummyPayment);

export default router;

