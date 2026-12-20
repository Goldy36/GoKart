import mongoose from "mongoose";

const orderToppingSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    quantity: { type: Number, default: 1 },
    unitPrice: { type: Number, default: 0 },
    totalPrice: { type: Number, default: 0 }
  },
  { _id: false }
);

const orderItemSchema = new mongoose.Schema(
  {
    foodItem: { type: mongoose.Schema.Types.ObjectId, ref: "FoodItem", required: true },
    name: String,
    price: { type: Number, required: true, min: 0.01, max: 1000000 },
    quantity: { type: Number, required: true, min: 1, max: 20, validate: Number.isSafeInteger },
    customization: {
      toppings: [orderToppingSchema],
      specialInstructions: String
    }
  },
  { _id: false }
);

const timelineSchema = new mongoose.Schema(
  {
    status: String,
    at: { type: Date, default: Date.now }
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    restaurant: { type: mongoose.Schema.Types.ObjectId, ref: "Restaurant", required: true },
    deliveryPartner: { type: mongoose.Schema.Types.ObjectId, ref: "DeliveryPartner" },
    items: [orderItemSchema],
    status: {
      type: String,
      enum: [
        "Placed",
        "Accepted",
        "Rejected",
        "Preparing",
        "Ready",
        "Picked Up",
        "Out for Delivery",
        "Delivered"
      ],
      default: "Placed"
    },
    timeline: [timelineSchema],
    subtotal: { type: Number, min: 0.01, required: true, validate: Number.isFinite },
    deliveryFee: Number,
    taxes: Number,
    discount: { type: Number, default: 0 },
    promoCode: String,
    promoDescription: String,
    total: { type: Number, min: 0.01, required: true, validate: Number.isFinite },
    address: {
      line1: String,
      city: String,
      state: String,
      zipCode: String,
      lat: Number,
      lng: Number
    },
    estimatedDeliveryMins: Number,
    estimatedDeliveryAt: Date,
    estimatedDistanceKm: Number,
    etaConfidence: {
      type: String,
      enum: ["low", "medium", "high"],
      default: "low"
    },
    paymentStatus: {
      type: String,
      enum: ["Pending", "Paid", "Failed", "COD"],
      default: "Pending"
    }
  },
  { timestamps: true, optimisticConcurrency: true }
);

export default mongoose.model("Order", orderSchema);
