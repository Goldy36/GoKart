import { Router } from "express";
import { listPublicFoodItems, listRestaurants, restaurantDetails } from "../controllers/userController.js";

const router = Router();

router.get("/restaurants", listRestaurants);
router.get("/restaurants/:restaurantId", restaurantDetails);
router.get("/foods", listPublicFoodItems);

export default router;
