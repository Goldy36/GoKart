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

  const order = await Order.findById(orderId);
  if (!order) throw new ApiError(StatusCodes.NOT_FOUND, "Order not found");
  if (order.user.toString() !== req.user._id.toString()) {
    throw new ApiError(StatusCodes.FORBIDDEN, "Forbidden");
  }

  let status = "success";
  if (method === "Card") {
    const isValid =
      cardNumber === validTestCard.cardNumber && expiry === validTestCard.expiry && cvv === validTestCard.cvv;
    status = isValid ? "success" : "failed";
  }
  if (method === "UPI" && !upiId) status = "failed";

  const payment = await Payment.create({
    order: order._id,
    user: req.user._id,
    method,
    amount: order.total,
    status,
    transactionId: `GKTXN-${Date.now()}`
  });

  if (status === "success") {
    order.paymentStatus = "Paid";
    if (order.status === "Placed") {
      order.status = "Accepted";
      order.timeline.push({ status: "Accepted", at: new Date() });
    }
  } else {
    order.paymentStatus = "Failed";
  }
  await order.save();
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
