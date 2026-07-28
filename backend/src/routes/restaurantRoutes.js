import { Router } from "express";
import { auth, authorize } from "../middleware/auth.js";
import {
  addFoodItem,
  addRestaurantOffer,
  deleteFoodItem,
  deleteRestaurantOffer,
  getRestaurantDashboard,
  getRestaurantFeedback,
  getRestaurantNotifications,
  getRestaurantOrders,
  getRestaurantReviews,
  listRestaurantMenuItems,
  markNotificationRead,
  replyToReview,
  replaceRestaurantOffers,
  updateRestaurantOffer,
  toggleFoodItemAvailability,
  updateFoodItem,
  updateOrderStatusByRestaurant,
  upsertRestaurantProfile
} from "../controllers/restaurantController.js";

const router = Router();

router.use(auth, authorize("restaurantOwner", "restaurant"));
router.get("/dashboard", getRestaurantDashboard);
router.post("/profile", upsertRestaurantProfile);
router.post("/offers", addRestaurantOffer);
router.put("/offers", replaceRestaurantOffers);
router.put("/offers/:offerId", updateRestaurantOffer);
router.delete("/offers/:offerId", deleteRestaurantOffer);
router.get("/food-items", listRestaurantMenuItems);
router.post("/food-items", addFoodItem);
router.put("/food-items/:foodItemId", updateFoodItem);
router.delete("/food-items/:foodItemId", deleteFoodItem);
router.patch("/food-items/:foodItemId/toggle", toggleFoodItemAvailability);
router.get("/orders", getRestaurantOrders);
router.get("/feedback", getRestaurantFeedback);
router.get("/reviews", getRestaurantReviews);
router.post("/reviews/:reviewId/reply", replyToReview);
router.get("/notifications", getRestaurantNotifications);
router.patch("/notifications/:notificationId/read", markNotificationRead);
router.patch("/orders/:orderId/status", updateOrderStatusByRestaurant);

export default router;
