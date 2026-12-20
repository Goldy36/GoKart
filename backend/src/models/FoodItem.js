import mongoose from "mongoose";

const toppingOptionSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    price: { type: Number, min: 0, max: 1000000, default: 0 },
    maxQuantity: { type: Number, default: 3, min: 1, max: 100, validate: Number.isSafeInteger }
  },
  { _id: false }
);

const foodItemSchema = new mongoose.Schema(
  {
    restaurant: { type: mongoose.Schema.Types.ObjectId, ref: "Restaurant", required: true },
    name: { type: String, required: true },
    description: String,
    image: String,
    category: String,
    price: { type: Number, required: true, min: 0.01, max: 1000000 },
    discountPrice: { type: Number, min: 0, max: 1000000 },
    cuisine: String,
    tasteTags: [String],
    moodTags: [String],
    isVeg: { type: Boolean, default: false },
    isAvailable: { type: Boolean, default: true },
    ingredients: [String],
    calories: Number,
    stockQuantity: { type: Number, default: 0 },
    lowStockThreshold: { type: Number, default: 5 },
    rating: { type: Number, default: 4.3 },
    customization: {
      allowToppings: { type: Boolean, default: undefined },
      toppingOptions: [toppingOptionSchema],
      allowSpecialInstructions: { type: Boolean, default: true }
    }
  },
  { timestamps: true }
);

export default mongoose.model("FoodItem", foodItemSchema);
