import mongoose from "mongoose";
import { createHash, randomBytes } from "node:crypto";
import User from "./User.js";
import Restaurant from "./Restaurant.js";

const sessionSchema = new mongoose.Schema({
  _id: String,
  user: { type: mongoose.Schema.Types.ObjectId, required: true },
  role: { type: String, required: true },
  restaurant: mongoose.Schema.Types.ObjectId,
  expiresAt: { type: Date, expires: 0, required: true }
});
export const Session = mongoose.model("Session", sessionSchema);
export const cookieName = "gokart_session";
const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/"
};
const digest = value => createHash("sha256").update(value).digest("hex");

export async function startSession(req, res, user, restaurant, role = user.role) {
  const secret = randomBytes(32).toString("hex");
  const maxAge = user.role === "admin" ? 30 * 60_000 : 24 * 60 * 60_000;
  if (req.cookies[cookieName]) await endSession(req, res);
  await Session.create({
    _id: digest(secret), user: user._id, role, restaurant,
    expiresAt: new Date(Date.now() + maxAge)
  });
  res.cookie(cookieName, secret, { ...cookieOptions, maxAge });
}

export async function endSession(req, res) {
  const secret = req.cookies[cookieName];
  if (secret) await Session.deleteOne({ _id: digest(secret) });
  res.clearCookie(cookieName, cookieOptions);
}

export async function readSession(secret) {
  if (!secret || !/^[a-f0-9]{64}$/.test(secret)) return null;
  return Session.findOne({ _id: digest(secret), expiresAt: { $gt: new Date() } });
}

export async function resolveSession(secret) {
  const session = await readSession(secret);
  if (!session || session.role === "portal") return null;
  const user = await User.findOne({ _id: session.user, role: session.role, suspended: { $ne: true } }).select("-password");
  if (!user || /^dev\..*@gokart\.local$/i.test(user.email)) return null;
  if (session.restaurant && !await Restaurant.exists({
    _id: session.restaurant, owner: user._id, portalAccessEnabled: true
  })) return null;
  return { session, user };
}
