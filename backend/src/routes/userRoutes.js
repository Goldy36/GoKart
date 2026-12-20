import { onlyFields } from "../middleware/validateRequest.js";
import { Router } from "express";
import { auth, authorize } from "../middleware/auth.js";
import {
  addAddress,
  addReview,
  addToCart,
  listAvailablePromos,
  deleteAddress,
  getCartEstimate,
  getCart,
  getMyOrders,
  getOrderDetails,
  getMyFeedback,
  getFavourites,
  listRestaurants,
  placeOrder,
  removeFromCart,
  submitFeedback,
  restaurantDetails,
  toggleFavourite,
  updateCartItemQuantity,
  updateProfile
} from "../controllers/userController.js";

const router = Router();

router.use(auth, authorize("user"));
router.put("/profile", updateProfile);
router.post("/addresses", addAddress);
router.delete("/addresses/:addressId", deleteAddress);
router.get("/restaurants", listRestaurants);
router.get("/restaurants/:restaurantId", restaurantDetails);
router.post("/cart", onlyFields("foodItemId", "quantity"), addToCart);
router.get("/cart", getCart);
router.get("/cart/estimate", getCartEstimate);
router.get("/cart/promos", listAvailablePromos);
router.patch("/cart/:foodItemId", onlyFields("quantity"), updateCartItemQuantity);
router.delete("/cart/:foodItemId", removeFromCart);
router.post("/favourites", toggleFavourite);
router.get("/favourites", getFavourites);
router.post("/orders", onlyFields("addressId", "promoCode", "itemCustomizations"), placeOrder);
router.get("/orders", getMyOrders);
router.get("/orders/:orderId", getOrderDetails);
router.post("/feedback", submitFeedback);
router.get("/feedback", getMyFeedback);
router.post("/reviews", addReview);

export default router;
