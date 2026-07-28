import mongoose from "mongoose";

export const connectDB = async () => {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    throw new Error("MONGO_URI is missing in environment variables");
  }

  const localFallbackUri = "mongodb://127.0.0.1:27017/gokart";
  const isAtlasPlaceholder = /@cluster\.mongodb\.net(\/|$)/i.test(uri);

  try {
    await mongoose.connect(uri);
    console.log("MongoDB connected");
  } catch (error) {
    if (!isAtlasPlaceholder) throw error;
    console.warn("MONGO_URI appears to be a placeholder. Falling back to local MongoDB.");
    await mongoose.connect(localFallbackUri);
    console.log("MongoDB connected (local fallback)");
  }
};
