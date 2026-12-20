import mongoose from "mongoose";

const feedbackSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    order: { type: mongoose.Schema.Types.ObjectId, ref: "Order", required: true },
    restaurant: { type: mongoose.Schema.Types.ObjectId, ref: "Restaurant", required: true },
    ratings: {
      foodQuality: { type: Number, min: 0, max: 5, required: true },
      packaging: { type: Number, min: 0, max: 5, required: true },
      deliveryExperience: { type: Number, min: 0, max: 5, required: true },
      valueForMoney: { type: Number, min: 0, max: 5, required: true }
    },
    reviewed: { type: Boolean, default: false },
    comment: { type: String, trim: true, maxlength: 500 }
  },
  { timestamps: true }
);

feedbackSchema.index({ user: 1, order: 1 }, { unique: true });

export default mongoose.model("Feedback", feedbackSchema);
