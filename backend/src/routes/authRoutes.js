import { Router } from "express";
import {
  forgotRestaurantPortalPassword,
  getMe,
  login,
  loginRestaurantPortal,
  register
} from "../controllers/authController.js";
import { auth } from "../middleware/auth.js";

const router = Router();

router.post("/register", register);
router.post("/login", login);
router.post("/restaurant-login", loginRestaurantPortal);
router.post("/restaurant-forgot-password", forgotRestaurantPortalPassword);
router.get("/me", auth, getMe);

export default router;
