import AdminEvent from "../models/AdminEvent.js";
import { ApiError } from "../utils/ApiError.js";
import { emitOrderUpdate } from "../sockets/index.js";

import User from "../models/User.js";
import { Session } from "../models/Session.js";
import Restaurant from "../models/Restaurant.js";
import DeliveryPartner from "../models/DeliveryPartner.js";
import Order from "../models/Order.js";
import Feedback from "../models/Feedback.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { generatePortalCredentialsForRestaurant } from "./restaurantController.js";

const record = (req, action, target) => AdminEvent.create({
  actor: req.user._id, action, target: target.name || target.user?.name || String(target._id), targetId: target._id
});

export const getAdminDashboard = asyncHandler(async (_req, res) => {
  const [totalUsers, totalRestaurants, totalDeliveryPartners, totalOrders, deliveredOrders, signedIn] =
    await Promise.all([
      User.countDocuments({ role: "user" }),
      Restaurant.countDocuments(),
      DeliveryPartner.countDocuments(),
      Order.countDocuments(),
      Order.find({ status: "Delivered" }).select("total createdAt"),
      Session.distinct("user", { role: "user", expiresAt: { $gt: new Date() } })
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
      activeUsers: signedIn.length
    },
    charts: {
      dailyOrders: Object.entries(dailyOrders).map(([date, count]) => ({ date, count }))
    }
  });
});

export const listUsers = asyncHandler(async (_req, res) => {
  const users = await User.find().select("name email role suspended createdAt").sort({ createdAt: -1 });
  res.json({ success: true, users });
});

export const listRestaurants = asyncHandler(async (_req, res) => {
  const restaurants = await Restaurant.find().select("name city owner isActive listingPaused portalAccessEnabled portalLoginId").populate("owner", "name email").sort({ createdAt: -1 });
  res.json({ success: true, restaurants });
});

export const generateRestaurantPortalCredentials = asyncHandler(async (req, res) => {
  const forceReset = String(req.query.reset || req.body?.reset || "").toLowerCase() === "true";
  const filter = req.params.id ? { _id: req.params.id } : {};
  const restaurants = await Restaurant.find(filter).select("+portalPasswordHash").populate("owner", "name email role").sort({ createdAt: 1 });
  if (req.params.id && !["restaurantOwner", "restaurant"].includes(restaurants[0]?.owner?.role)) throw new ApiError(409, "Restaurant owner unavailable");
  const credentials = [];
  for (const restaurant of restaurants) {
    if (!["restaurantOwner", "restaurant"].includes(restaurant.owner?.role)) continue;
    const generated = await generatePortalCredentialsForRestaurant(restaurant, { forceReset });
    if (generated.generated) await Session.deleteMany({ restaurant: restaurant._id, role: { $ne: "portal" } });
    if (generated.generated) await record(req, "Issued restaurant credentials", restaurant);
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
  const deliveryPartners = await DeliveryPartner.find().populate("user", "name email suspended");
  res.json({ success: true, deliveryPartners });
});

export const listOrders = asyncHandler(async (_req, res) => {
  const orders = await Order.find().select("user restaurant items status paymentStatus total createdAt deliveryPartner")
    .populate("user", "name")
    .populate("restaurant", "name")
    .populate({ path: "deliveryPartner", select: "user", populate: { path: "user", select: "name" } })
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

export const listEvents = asyncHandler(async (_req, res) => {
  const events = await AdminEvent.find().sort({ createdAt: -1 }).limit(100).populate("actor", "name");
  res.json({ events });
});

function toggle(model, field, labels, scope = {}, afterUpdate) {
  return asyncHandler(async (req, res) => {
    const enabled = req.body[field];
    if (typeof enabled !== "boolean") throw new ApiError(400, "Choose a valid state");
    const target = await model.findOneAndUpdate(
      { _id: req.params.id, ...scope }, { $set: { [field]: enabled } }, { new: true, runValidators: true }
    );
    if (!target) throw new ApiError(404, "Record unavailable");
    if (afterUpdate) await afterUpdate(target);
    await record(req, labels[Number(enabled)], target);
    res.json({ success: true });
  });
}

export const suspendCustomer = toggle(User, "suspended", ["Restored customer", "Suspended customer"],
  { role: "user" }, user => user.suspended && Session.deleteMany({ user: user._id, role: "user" }));

export const signOutCustomer = asyncHandler(async (req, res) => {
  const customer = await User.findOne({ _id: req.params.id, role: "user" });
  if (!customer) throw new ApiError(404, "Customer unavailable");
  await Session.deleteMany({ user: customer._id, role: "user" });
  await record(req, "Signed out customer", customer);
  res.json({ success: true });
});

export const pauseListing = toggle(Restaurant, "listingPaused", ["Restored listing", "Paused listing"]);
export const setPortal = toggle(Restaurant, "portalAccessEnabled", ["Locked restaurant portal", "Unlocked restaurant portal"],
  {}, restaurant => !restaurant.portalAccessEnabled && Session.deleteMany({ restaurant: restaurant._id }));
export const setAvailability = toggle(DeliveryPartner, "isAvailable", ["Paused new deliveries", "Resumed new deliveries"],
  {}, partner => partner.populate("user", "name"));
export const markFeedback = toggle(Feedback, "reviewed", ["Reopened feedback", "Reviewed feedback"],
  {}, feedback => feedback.populate("user", "name"));

const transitions = { Accepted: "Placed", Preparing: "Accepted", Ready: "Preparing", Rejected: "Placed" };
export const processOrder = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (typeof status !== "string" || !Object.hasOwn(transitions, status)) throw new ApiError(400, "Invalid order action");
  const order = await Order.findOneAndUpdate({
    _id: req.params.id, status: transitions[status], deliveryPartner: null,
    paymentStatus: { $in: status === "Rejected" ? ["Pending", "Failed", "COD"] : ["Paid", "COD"] }
  }, {
    $set: { status }, $push: { timeline: { status, at: new Date() } }, $inc: { __v: 1 }
  }, { new: true, runValidators: true });
  if (!order) throw new ApiError(409, "Check the payment, assignment and current order status. Refresh to continue.");
  emitOrderUpdate(order);
  await record(req, "Order " + status.toLowerCase(), order);
  res.json({ success: true });
});
