import { StatusCodes } from "http-status-codes";
import Order from "../models/Order.js";
import Payment from "../models/Payment.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { emitOrderUpdate } from "../sockets/index.js";

const validTestCard = {
  cardNumber: "4242424242424242",
  expiry: "12/30",
  cvv: "123"
};

export const processDummyPayment = asyncHandler(async (req, res) => {
  const { orderId, method, upiId, cardNumber, expiry, cvv } = req.body;
  if (!["UPI", "Card", "COD"].includes(method)) {
    throw new ApiError(StatusCodes.BAD_REQUEST, "Invalid payment method");
  }

  if (method === "UPI" && !String(upiId || "").trim()) {
    throw new ApiError(StatusCodes.BAD_REQUEST, "UPI ID is required");
  }

  if (method === "Card" && (!cardNumber || !expiry || !cvv)) {
    throw new ApiError(StatusCodes.BAD_REQUEST, "Card details are required");
  }

  const order = await Order.findOne({ _id: orderId, user: req.user._id });
  if (!order) throw new ApiError(404, "Order not found");
  if (!Number.isFinite(order.total) || order.total <= 0 || !["Pending", "Failed"].includes(order.paymentStatus)
      || ["Delivered", "Rejected"].includes(order.status)) throw new ApiError(409, "Order cannot be paid");
  if (method !== "COD" && process.env.NODE_ENV !== "development" && process.env.NODE_ENV !== "test")
    throw new ApiError(400, "Online test payments are disabled");

  let status = "success";
  if (method === "Card") {
    const isValid =
      cardNumber === validTestCard.cardNumber && expiry === validTestCard.expiry && cvv === validTestCard.cvv;
    status = isValid ? "success" : "failed";
  }
  if (method === "UPI" && !upiId) status = "failed";


  if (status === "success") {
    order.paymentStatus = method === "COD" ? "COD" : "Paid";
    if (order.status === "Placed") {
      order.status = "Accepted";
      order.timeline.push({ status: "Accepted", at: new Date() });
    }
  } else {
    order.paymentStatus = "Failed";
  }
  await order.save();
  const payment = await Payment.create({
    order: order._id, user: req.user._id, method, amount: order.total,
    status, transactionId: "GKTXN-" + Date.now()
  });
  emitOrderUpdate(order);

  res.status(StatusCodes.OK).json({
    success: true,
    payment,
    invoice: {
      orderId: order._id,
      amount: order.total,
      status,
      date: new Date().toISOString()
    }
  });
});
