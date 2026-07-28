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
    price: Number,
    quantity: Number,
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
    subtotal: Number,
    deliveryFee: Number,
    taxes: Number,
    discount: { type: Number, default: 0 },
    promoCode: String,
    promoDescription: String,
    total: Number,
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
  { timestamps: true }
);

export default mongoose.model("Order", orderSchema);
