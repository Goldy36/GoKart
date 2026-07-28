import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    restaurant: { type: mongoose.Schema.Types.ObjectId, ref: "Restaurant", required: true },
    type: {
      type: String,
      enum: ["new_order", "low_inventory", "high_sales_day", "new_review"],
      required: true
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    metadata: mongoose.Schema.Types.Mixed,
    read: { type: Boolean, default: false }
  },
  { timestamps: true }
);

export default mongoose.model("Notification", notificationSchema);
