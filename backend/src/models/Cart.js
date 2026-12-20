import mongoose from "mongoose";

const cartItemSchema = new mongoose.Schema(
  {
    foodItem: { type: mongoose.Schema.Types.ObjectId, ref: "FoodItem", required: true },
    quantity: { type: Number, required: true, min: 1, max: 20, validate: Number.isSafeInteger }
  },
  { _id: false }
);

const cartSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", unique: true, required: true },
    items: [cartItemSchema]
  },
  { timestamps: true, optimisticConcurrency: true }
);

export default mongoose.model("Cart", cartSchema);

