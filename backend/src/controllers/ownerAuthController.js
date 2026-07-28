import { StatusCodes } from "http-status-codes";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import RestaurantOwner from "../models/RestaurantOwner.js";
import Restaurant from "../models/Restaurant.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";

// Generate JWT Token
const generateToken = (id, restaurantId) => {
  return jwt.sign(
    { id, restaurantId },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
};

// Register Restaurant Owner
export const registerRestaurantOwner = asyncHandler(async (req, res, next) => {
  const { restaurantId, loginId, password, fullName, email, phone } = req.body;

  // Validation
  if (!restaurantId || !loginId || !password || !fullName || !email || !phone) {
    return next(new ApiError(StatusCodes.BAD_REQUEST, "All fields are required"));
  }

  // Check if restaurant exists
  const restaurant = await Restaurant.findById(restaurantId);
  if (!restaurant) {
    return next(new ApiError(StatusCodes.NOT_FOUND, "Restaurant not found"));
  }

  // Check if owner already exists for this restaurant
  const existingOwner = await RestaurantOwner.findOne({ restaurant: restaurantId });
  if (existingOwner) {
    return next(new ApiError(StatusCodes.BAD_REQUEST, "Owner already registered for this restaurant"));
  }

  // Check if loginId already exists
  const existingLoginId = await RestaurantOwner.findOne({ loginId: loginId.toLowerCase() });
  if (existingLoginId) {
    return next(new ApiError(StatusCodes.BAD_REQUEST, "Login ID already exists"));
  }

  // Check if email already exists
  const existingEmail = await RestaurantOwner.findOne({ email: email.toLowerCase() });
  if (existingEmail) {
    return next(new ApiError(StatusCodes.BAD_REQUEST, "Email already registered"));
  }

  // Create new owner
  const restaurantOwner = new RestaurantOwner({
    restaurant: restaurantId,
    loginId: loginId.toLowerCase(),
    passwordHash: password,
    fullName,
    email: email.toLowerCase(),
    phone
  });

  await restaurantOwner.save();

  // Update restaurant with owner reference
  restaurant.restaurantOwner = restaurantOwner._id;
  await restaurant.save();

  // Generate token
  const token = generateToken(restaurantOwner._id, restaurantId);

  return res.status(StatusCodes.CREATED).json({
    success: true,
    message: "Restaurant owner registered successfully",
    token,
    owner: {
      id: restaurantOwner._id,
      loginId: restaurantOwner.loginId,
      fullName: restaurantOwner.fullName,
      email: restaurantOwner.email,
      restaurant: {
        id: restaurant._id,
        name: restaurant.name,
        image: restaurant.image
      }
    }
  });
});

// Login Restaurant Owner
export const loginRestaurantOwner = asyncHandler(async (req, res, next) => {
  const { loginId, password } = req.body;

  // Validation
  if (!loginId || !password) {
    return next(new ApiError(StatusCodes.BAD_REQUEST, "Login ID and password are required"));
  }

  // Find owner by loginId
  const owner = await RestaurantOwner.findOne({ loginId: loginId.toLowerCase() });
  if (!owner) {
    return next(new ApiError(StatusCodes.UNAUTHORIZED, "Invalid login ID or password"));
  }

  // Check if owner is active
  if (!owner.isActive) {
    return next(new ApiError(StatusCodes.FORBIDDEN, "Your account has been disabled"));
  }

  // Compare password
  const isPasswordValid = await owner.comparePassword(password);
  if (!isPasswordValid) {
    return next(new ApiError(StatusCodes.UNAUTHORIZED, "Invalid login ID or password"));
  }

  // Get restaurant details
  const restaurant = await Restaurant.findById(owner.restaurant);
  if (!restaurant) {
    return next(new ApiError(StatusCodes.NOT_FOUND, "Restaurant not found"));
  }

  // Update lastLogin
  owner.lastLogin = new Date();
  await owner.save();

  // Generate token
  const token = generateToken(owner._id, restaurant._id);

  return res.status(StatusCodes.OK).json({
    success: true,
    message: "Login successful",
    token,
    owner: {
      id: owner._id,
      fullName: owner.fullName,
      email: owner.email,
      loginId: owner.loginId,
      restaurant: {
        id: restaurant._id,
        name: restaurant.name,
        image: restaurant.image,
        city: restaurant.city
      }
    }
  });
});

// Get Restaurant Owner Profile
export const getOwnerProfile = asyncHandler(async (req, res, next) => {
  const owner = await RestaurantOwner.findById(req.owner.id).select("-passwordHash");

  if (!owner) {
    return next(new ApiError(StatusCodes.NOT_FOUND, "Owner not found"));
  }

  const restaurant = await Restaurant.findById(owner.restaurant);

  return res.status(StatusCodes.OK).json({
    success: true,
    owner: {
      id: owner._id,
      fullName: owner.fullName,
      email: owner.email,
      phone: owner.phone,
      loginId: owner.loginId,
      isActive: owner.isActive,
      twoFactorEnabled: owner.twoFactorEnabled,
      permissions: owner.permissions,
      restaurant: {
        id: restaurant._id,
        name: restaurant.name,
        image: restaurant.image,
        city: restaurant.city
      }
    }
  });
});

// Update Owner Profile
export const updateOwnerProfile = asyncHandler(async (req, res, next) => {
  const { fullName, phone, email } = req.body;

  const owner = await RestaurantOwner.findById(req.owner.id);
  if (!owner) {
    return next(new ApiError(StatusCodes.NOT_FOUND, "Owner not found"));
  }

  // Check if new email already exists (if being changed)
  if (email && email !== owner.email) {
    const existingEmail = await RestaurantOwner.findOne({ email: email.toLowerCase() });
    if (existingEmail) {
      return next(new ApiError(StatusCodes.BAD_REQUEST, "Email already registered"));
    }
    owner.email = email.toLowerCase();
  }

  if (fullName) owner.fullName = fullName;
  if (phone) owner.phone = phone;

  await owner.save();

  return res.status(StatusCodes.OK).json({
    success: true,
    message: "Profile updated successfully",
    owner: {
      id: owner._id,
      fullName: owner.fullName,
      email: owner.email,
      phone: owner.phone
    }
  });
});

// Change Password
export const changePassword = asyncHandler(async (req, res, next) => {
  const { currentPassword, newPassword, confirmPassword } = req.body;

  if (!currentPassword || !newPassword || !confirmPassword) {
    return next(new ApiError(StatusCodes.BAD_REQUEST, "All fields are required"));
  }

  if (newPassword !== confirmPassword) {
    return next(new ApiError(StatusCodes.BAD_REQUEST, "Passwords do not match"));
  }

  if (newPassword.length < 6) {
    return next(new ApiError(StatusCodes.BAD_REQUEST, "Password must be at least 6 characters"));
  }

  const owner = await RestaurantOwner.findById(req.owner.id);
  if (!owner) {
    return next(new ApiError(StatusCodes.NOT_FOUND, "Owner not found"));
  }

  // Verify current password
  const isPasswordValid = await owner.comparePassword(currentPassword);
  if (!isPasswordValid) {
    return next(new ApiError(StatusCodes.UNAUTHORIZED, "Current password is incorrect"));
  }

  owner.passwordHash = newPassword;
  await owner.save();

  return res.status(StatusCodes.OK).json({
    success: true,
    message: "Password changed successfully"
  });
});

// Logout
export const logoutRestaurantOwner = asyncHandler(async (req, res) => {
  return res.status(StatusCodes.OK).json({
    success: true,
    message: "Logged out successfully"
  });
});

// Forgot Password - Send Reset Token
export const forgotPassword = asyncHandler(async (req, res, next) => {
  const { email } = req.body;

  if (!email) {
    return next(new ApiError(StatusCodes.BAD_REQUEST, "Email is required"));
  }

  const owner = await RestaurantOwner.findOne({ email: email.toLowerCase() });
  if (!owner) {
    return next(new ApiError(StatusCodes.NOT_FOUND, "Owner with this email not found"));
  }

  // Generate reset token
  const resetToken = owner.generatePasswordResetToken();
  await owner.save();

  // TODO: Send email with reset token
  // For now, return the token in response (in production, send via email)
  return res.status(StatusCodes.OK).json({
    success: true,
    message: "Password reset token generated. Check your email.",
    resetToken // Remove this in production - send via email only
  });
});

// Reset Password
export const resetPassword = asyncHandler(async (req, res, next) => {
  const { resetToken, newPassword, confirmPassword } = req.body;

  if (!resetToken || !newPassword || !confirmPassword) {
    return next(new ApiError(StatusCodes.BAD_REQUEST, "All fields are required"));
  }

  if (newPassword !== confirmPassword) {
    return next(new ApiError(StatusCodes.BAD_REQUEST, "Passwords do not match"));
  }

  const hashedToken = crypto.createHash("sha256").update(resetToken).digest("hex");

  const owner = await RestaurantOwner.findOne({
    passwordResetToken: hashedToken,
    passwordResetExpires: { $gt: Date.now() }
  });

  if (!owner) {
    return next(new ApiError(StatusCodes.BAD_REQUEST, "Invalid or expired reset token"));
  }

  owner.passwordHash = newPassword;
  owner.passwordResetToken = undefined;
  owner.passwordResetExpires = undefined;
  await owner.save();

  return res.status(StatusCodes.OK).json({
    success: true,
    message: "Password reset successfully"
  });
});
