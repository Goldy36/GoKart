import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { StatusCodes } from "http-status-codes";
import User from "../models/User.js";
import DeliveryPartner from "../models/DeliveryPartner.js";
import Restaurant from "../models/Restaurant.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";

const generateToken = (id, role) =>
  jwt.sign({ id, role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || "7d" });

const shapeUserPayload = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role
});

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, role = "user", phone } = req.body;
  const normalizedRole = role === "restaurant" ? "restaurantOwner" : role;
  const existing = await User.findOne({ email });
  if (existing) throw new ApiError(StatusCodes.BAD_REQUEST, "Email already in use");

  const user = await User.create({ name, email, password, role: normalizedRole, phone });
  if (normalizedRole === "delivery") {
    await DeliveryPartner.create({ user: user._id });
  }

  const token = generateToken(user._id, user.role);
  res.status(StatusCodes.CREATED).json({
    success: true,
    token,
    user: shapeUserPayload(user)
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email });
  if (!user) throw new ApiError(StatusCodes.UNAUTHORIZED, "Invalid credentials");

  const ok = await user.comparePassword(password);
  if (!ok) throw new ApiError(StatusCodes.UNAUTHORIZED, "Invalid credentials");

  const token = generateToken(user._id, user.role);
  res.json({
    success: true,
    token,
    user: shapeUserPayload(user)
  });
});

export const loginRestaurantPortal = asyncHandler(async (req, res) => {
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
  if (restaurant.owner.role !== "restaurantOwner") {
    restaurant.owner.role = "restaurantOwner";
    await restaurant.owner.save();
  }

  const token = generateToken(restaurant.owner._id, restaurant.owner.role);
  res.json({
    success: true,
    token,
    user: shapeUserPayload(restaurant.owner),
    restaurant: {
      id: restaurant._id,
      name: restaurant.name,
      portalLoginId: restaurant.portalLoginId
    }
  });
});

export const forgotRestaurantPortalPassword = asyncHandler(async (req, res) => {
  const restaurantLoginId = String(req.body.restaurantLoginId || "").trim().toUpperCase();
  const ownerEmail = String(req.body.ownerEmail || "").trim().toLowerCase();

  if (!restaurantLoginId || !ownerEmail) {
    throw new ApiError(StatusCodes.BAD_REQUEST, "Restaurant ID and owner email are required");
  }

  const restaurant = await Restaurant.findOne({ portalLoginId: restaurantLoginId })
    .select("+portalPasswordHash")
    .populate("owner");
  if (!restaurant || !restaurant.owner) {
    throw new ApiError(StatusCodes.NOT_FOUND, "Restaurant account not found");
  }

  if (String(restaurant.owner.email || "").toLowerCase() !== ownerEmail) {
    throw new ApiError(StatusCodes.UNAUTHORIZED, "Owner email does not match this Restaurant ID");
  }

  const tempPassword = `Temp@${Math.floor(100000 + Math.random() * 900000)}`;
  restaurant.portalPasswordHash = await bcrypt.hash(tempPassword, 10);
  restaurant.portalAccessEnabled = true;
  await restaurant.save();

  res.json({
    success: true,
    message: "Temporary password generated. Use it to login and rotate from admin if needed.",
    restaurantLoginId: restaurant.portalLoginId,
    temporaryPassword: tempPassword
  });
});

export const getMe = asyncHandler(async (req, res) => {
  res.json({ success: true, user: req.user });
});
