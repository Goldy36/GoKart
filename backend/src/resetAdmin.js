import "dotenv/config";
import { randomBytes } from "node:crypto";
import mongoose from "mongoose";
import { connectDB } from "./config/db.js";
import User from "./models/User.js";
import { Session } from "./models/Session.js";

const email = (process.argv[2] || "admin@gokart.com").trim().toLowerCase();
try {
  if (!process.stdout.isTTY) throw new Error("Use an interactive terminal");
  await connectDB();
  const admin = await User.findOne({ email, role: "admin" });
  if (!admin) throw new Error("Admin not found");
  const password = randomBytes(24).toString("base64url");
  admin.password = password;
  await admin.save();
  await Session.deleteMany({ user: admin._id });
  console.log("Save this new admin password in your password manager:", password);
} catch {
  console.error("Reset failed. Check the interactive terminal, database and admin email.");
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
