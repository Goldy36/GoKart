import { Router } from "express";
import { auth, authorize } from "../middleware/auth.js";
import { getAiSuggestions } from "../controllers/aiController.js";

const router = Router();

router.use(auth, authorize("user"));
router.post("/suggestions", getAiSuggestions);

export default router;

