import { startSession, endSession } from "../models/Session.js";
import bcrypt from "bcryptjs";
import { StatusCodes } from "http-status-codes";
import User from "../models/User.js";
import Restaurant from "../models/Restaurant.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";

const shapeUserPayload = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role
});

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, role = "user", phone } = req.body;
  if (role !== "user") throw new ApiError(403, "Staff registration requires an administrator");
  if (typeof password !== "string" || password.length < 8 || Buffer.byteLength(password) > 72 ||
      typeof email !== "string" || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email) ||
      typeof name !== "string" || !name.trim()) throw new ApiError(400, "Invalid account details");
  const user = await User.create({ name, email, password, role: "user", phone });
  await startSession(req, res, user);
  res.status(StatusCodes.CREATED).json({
    success: true,
    user: shapeUserPayload(user)
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (typeof email !== "string" || typeof password !== "string" || Buffer.byteLength(password) > 72)
    throw new ApiError(400, "Invalid login details");
  const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+password");
  if (!user) throw new ApiError(StatusCodes.UNAUTHORIZED, "Invalid credentials");

  const ok = await user.comparePassword(password);
  if (!ok) throw new ApiError(StatusCodes.UNAUTHORIZED, "Invalid credentials");

  if (user.suspended) throw new ApiError(403, "Account suspended. Contact support.");
  if (req.body.role && req.body.role !== user.role) throw new ApiError(403, "Choose the correct account type");
  if (["restaurant", "restaurantOwner"].includes(user.role)) throw new ApiError(403, "Use restaurant login");
  if (user.role === "admin" && password === "Admin@123") throw new ApiError(403, "Replace the demo admin password on the server");
  await startSession(req, res, user);
  res.json({
    success: true,
    user: shapeUserPayload(user)
  });
});

export const loginRestaurantPortal = asyncHandler(async (req, res) => {
  if (typeof req.body.password !== "string" || Buffer.byteLength(req.body.password) > 72) throw new ApiError(400, "Invalid password");
  const restaurantLoginId = String(req.body.restaurantLoginId || "").trim().toUpperCase();
  const password = String(req.body.password || "");

  if (!restaurantLoginId || !password) {
    throw new ApiError(StatusCodes.BAD_REQUEST, "Restaurant ID and password are required");
  }

  const restaurant = await Restaurant.findOne({ portalLoginId: restaurantLoginId })
    .select("+portalPasswordHash")
    .populate("owner");
  if (!restaurant || !restaurant.portalPasswordHash) {
    throw new ApiError(StatusCodes.UNAUTHORIZED, "Invalid restaurant credentials");
  }
  if (!restaurant.portalAccessEnabled) {
    throw new ApiError(StatusCodes.FORBIDDEN, "Restaurant portal access is disabled");
  }

  const isValid = await bcrypt.compare(password, restaurant.portalPasswordHash);
  if (!isValid) {
    throw new ApiError(StatusCodes.UNAUTHORIZED, "Invalid restaurant credentials");
  }

  if (!restaurant.owner) {
    throw new ApiError(StatusCodes.UNAUTHORIZED, "Restaurant owner account missing");
  }
  if (!["restaurantOwner", "restaurant"].includes(restaurant.owner.role)) {
    throw new ApiError(403, "Restaurant owner account required");
  }
  await startSession(req, res, restaurant.owner, restaurant._id);
  res.json({
    success: true,
    user: shapeUserPayload(restaurant.owner),
    restaurant: {
      id: restaurant._id,
      name: restaurant.name,
      portalLoginId: restaurant.portalLoginId
    }
  });
});

export const logout = asyncHandler(async (req, res) => {
  await endSession(req, res);
  res.sendStatus(204);
});

export const getMe = asyncHandler(async (req, res) => {
  res.json({ success: true, user: req.user });
});
