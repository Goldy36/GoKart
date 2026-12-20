import { StatusCodes } from "http-status-codes";
import DeliveryPartner from "../models/DeliveryPartner.js";
import Order from "../models/Order.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { emitOrderUpdate } from "../sockets/index.js";

export const getDeliveryDashboard = asyncHandler(async (req, res) => {
  const partner = await DeliveryPartner.findOne({ user: req.user._id });
  if (!partner) throw new ApiError(StatusCodes.NOT_FOUND, "Delivery partner not found");

  const [assignedOrders, availableOrders] = await Promise.all([
    Order.find({ deliveryPartner: partner._id, status: { $ne: "Delivered" } })
      .populate("restaurant", "name")
      .sort({ createdAt: -1 }),
    !partner.isAvailable ? [] : Order.find({
      deliveryPartner: { $exists: false },
      status: { $in: ["Accepted", "Preparing", "Ready"] }
    })
      .select("restaurant status total")
      .populate("restaurant", "name")
      .sort({ createdAt: -1 })
  ]);

  res.json({ success: true, partner, assignedOrders, availableOrders });
});

export const acceptDeliveryOrder = asyncHandler(async (req, res) => {
  const partner = await DeliveryPartner.findOne({ user: req.user._id });
  if (!partner) throw new ApiError(StatusCodes.NOT_FOUND, "Delivery partner not found");

  if (!partner.isAvailable) throw new ApiError(403, "New assignments are paused");
  const order = await Order.findOneAndUpdate({
    _id: req.params.orderId, deliveryPartner: null, status: { $in: ["Accepted", "Preparing", "Ready"] }
  }, {
    $set: { deliveryPartner: partner._id, status: "Picked Up" },
    $push: { timeline: { status: "Picked Up", at: new Date() } },
    $inc: { __v: 1 }
  }, { new: true });
  if (!order) throw new ApiError(404, "Order unavailable");

  if (!partner.currentOrders.includes(order._id)) {
    partner.currentOrders.push(order._id);
    await partner.save();
  }

  emitOrderUpdate(order);
  res.json({ success: true, order });
});

export const updateDeliveryStatus = asyncHandler(async (req, res) => {
  const partner = await DeliveryPartner.findOne({ user: req.user._id });
  const { status } = req.body;
  if (!["Out for Delivery", "Delivered"].includes(status)) {
    throw new ApiError(StatusCodes.BAD_REQUEST, "Invalid delivery status");
  }

  if (!partner) throw new ApiError(403, "Delivery account required");
  const order = await Order.findOne({ _id: req.params.orderId, deliveryPartner: partner._id });
  if (!order || order.deliveryPartner?.toString() !== partner?._id.toString()) {
    throw new ApiError(StatusCodes.FORBIDDEN, "Order not assigned to you");
  }

  order.status = status;
  order.timeline.push({ status, at: new Date() });
  if (status === "Delivered") {
    order.paymentStatus = order.paymentStatus === "Pending" ? "COD" : order.paymentStatus;
    partner.currentOrders = partner.currentOrders.filter((id) => id.toString() !== order._id.toString());
    await partner.save();
  }
  await order.save();
  emitOrderUpdate(order);

  res.json({ success: true, order });
});
