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
    Order.find({
      deliveryPartner: { $exists: false },
      status: { $in: ["Accepted", "Preparing", "Ready"] }
    })
      .populate("restaurant", "name")
      .sort({ createdAt: -1 })
  ]);

  res.json({ success: true, partner, assignedOrders, availableOrders });
});

export const acceptDeliveryOrder = asyncHandler(async (req, res) => {
  const partner = await DeliveryPartner.findOne({ user: req.user._id });
  if (!partner) throw new ApiError(StatusCodes.NOT_FOUND, "Delivery partner not found");

  const order = await Order.findById(req.params.orderId);
  if (!order) throw new ApiError(StatusCodes.NOT_FOUND, "Order not found");

  order.deliveryPartner = partner._id;
  order.status = "Picked Up";
  order.timeline.push({ status: "Picked Up", at: new Date() });
  await order.save();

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

  const order = await Order.findById(req.params.orderId);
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
