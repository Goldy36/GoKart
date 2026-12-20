import mongoose from "mongoose";

const schema = new mongoose.Schema({
  actor: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  action: { type: String, required: true },
  target: String,
  targetId: mongoose.Schema.Types.ObjectId
}, { timestamps: true });

export default mongoose.model("AdminEvent", schema);
