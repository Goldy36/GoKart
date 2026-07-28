import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    restaurant: { type: mongoose.Schema.Types.ObjectId, ref: "Restaurant" },
    foodItem: { type: mongoose.Schema.Types.ObjectId, ref: "FoodItem" },
    rating: { type: Number, min: 1, max: 5, required: true },
    comment: String,
    reply: {
      text: String,
      at: Date
    }
  },
  { timestamps: true }
);

export default mongoose.model("Review", reviewSchema);
