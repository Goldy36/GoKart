import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema(
  {
    order: { type: mongoose.Schema.Types.ObjectId, ref: "Order", required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    method: { type: String, enum: ["UPI", "Card", "COD"], required: true },
    amount: { type: Number, required: true, min: 0.01, validate: Number.isFinite },
    status: { type: String, enum: ["success", "failed", "pending"], default: "pending" },
    transactionId: String
  },
  { timestamps: true }
);

export default mongoose.model("Payment", paymentSchema);

