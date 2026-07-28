import User from "../models/User.js";
import bcrypt from "bcryptjs";
import Restaurant from "../models/Restaurant.js";
import DeliveryPartner from "../models/DeliveryPartner.js";
import Order from "../models/Order.js";
import Feedback from "../models/Feedback.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { generatePortalCredentialsForRestaurant } from "./restaurantController.js";

export const getAdminDashboard = asyncHandler(async (_req, res) => {
  const [totalUsers, totalRestaurants, totalDeliveryPartners, totalOrders, deliveredOrders] =
    await Promise.all([
      User.countDocuments({ role: "user" }),
      Restaurant.countDocuments(),
      DeliveryPartner.countDocuments(),
      Order.countDocuments(),
      Order.find({ status: "Delivered" }).select("total createdAt")
    ]);

  const totalRevenue = deliveredOrders.reduce((sum, order) => sum + (order.total || 0), 0);
  const dailyOrders = {};
  for (const order of deliveredOrders) {
    const day = order.createdAt.toISOString().slice(0, 10);
    dailyOrders[day] = (dailyOrders[day] || 0) + 1;
  }

  res.json({
    success: true,
    metrics: {
      totalUsers,
      totalRestaurants,
      totalDeliveryPartners,
      totalOrders,
      totalRevenue,
      activeUsers: Math.floor(totalUsers * 0.37)
    },
    charts: {
      dailyOrders: Object.entries(dailyOrders).map(([date, count]) => ({ date, count }))
    }
  });
});

export const listUsers = asyncHandler(async (_req, res) => {
  const users = await User.find().select("-password").sort({ createdAt: -1 });
  res.json({ success: true, users });
});

export const listRestaurants = asyncHandler(async (_req, res) => {
  const restaurants = await Restaurant.find().populate("owner", "name email").sort({ createdAt: -1 });
  res.json({ success: true, restaurants });
});

export const generateRestaurantPortalCredentials = asyncHandler(async (req, res) => {
  const forceReset = String(req.query.reset || req.body?.reset || "").toLowerCase() === "true";
  const restaurants = await Restaurant.find().populate("owner", "name email").sort({ createdAt: 1 });
  const credentials = [];
  const fixedTemplates = [
    { name: "Pizza Hub", loginId: "REST001", password: "Pizza@123" },
    { name: "Burger Palace", loginId: "REST002", password: "Burger@123" },
    { name: "Spice Garden", loginId: "REST003", password: "Spice@123" },
    { name: "Chinese Wok", loginId: "REST004", password: "China@123" },
    { name: "Momos Point", loginId: "REST005", password: "Momos@123" }
  ];

  for (const [index, restaurant] of restaurants.entries()) {
    if (forceReset && index < fixedTemplates.length) {
      const preset = fixedTemplates[index];
      if (restaurant.owner && restaurant.owner.role !== "restaurantOwner") {
        restaurant.owner.role = "restaurantOwner";
        await restaurant.owner.save();
      }
      restaurant.name = preset.name;
      restaurant.portalLoginId = preset.loginId;
      restaurant.portalPasswordHash = await bcrypt.hash(preset.password, 10);
      restaurant.portalAccessEnabled = true;
      await restaurant.save();
      credentials.push({
        restaurantId: restaurant._id,
        restaurantName: restaurant.name,
        ownerName: restaurant.owner?.name,
        ownerEmail: restaurant.owner?.email,
        portalLoginId: preset.loginId,
        password: preset.password,
        generated: true
      });
      continue;
    }

    if (restaurant.owner && restaurant.owner.role !== "restaurantOwner") {
      restaurant.owner.role = "restaurantOwner";
      await restaurant.owner.save();
    }
    const generated = await generatePortalCredentialsForRestaurant(restaurant, { forceReset });
    credentials.push({
      restaurantId: restaurant._id,
      restaurantName: restaurant.name,
      ownerName: restaurant.owner?.name,
      ownerEmail: restaurant.owner?.email,
      portalLoginId: generated.portalLoginId,
      password: generated.password,
      generated: generated.generated
    });
  }

  res.json({
    success: true,
    forceReset,
    credentials,
    note: "Password is only returned when generated/reset in this request."
  });
});

export const listDeliveryPartners = asyncHandler(async (_req, res) => {
  const deliveryPartners = await DeliveryPartner.find().populate("user", "name email phone");
  res.json({ success: true, deliveryPartners });
});

export const listOrders = asyncHandler(async (_req, res) => {
  const orders = await Order.find()
    .populate("user", "name")
    .populate("restaurant", "name")
    .populate("deliveryPartner", "vehicleType")
    .sort({ createdAt: -1 });
  res.json({ success: true, orders });
});

export const listFeedback = asyncHandler(async (_req, res) => {
  const feedbacks = await Feedback.find()
    .populate("user", "name email")
    .populate("restaurant", "name")
    .populate("order", "status createdAt total")
    .sort({ createdAt: -1 });
  res.json({ success: true, feedbacks });
});
