import jwt from "jsonwebtoken";
import { StatusCodes } from "http-status-codes";
import RestaurantOwner from "../models/RestaurantOwner.js";
import { ApiError } from "../utils/ApiError.js";

// Authenticate Restaurant Owner Portal
export const portalAuth = async (req, _res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return next(new ApiError(StatusCodes.UNAUTHORIZED, "Not authorized - no token"));
  }

  const token = authHeader.split(" ")[1];
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const owner = await RestaurantOwner.findById(payload.id);
    
    if (!owner) {
      return next(new ApiError(StatusCodes.UNAUTHORIZED, "Owner not found"));
    }

    if (!owner.isActive) {
      return next(new ApiError(StatusCodes.FORBIDDEN, "Account is disabled"));
    }

    req.owner = owner;
    req.restaurantId = payload.restaurantId;
    return next();
  } catch (error) {
    return next(new ApiError(StatusCodes.UNAUTHORIZED, "Invalid or expired token"));
  }
};

// Verify owner permissions
export const checkPermission = (permission) => {
  return (req, _res, next) => {
    if (!req.owner || !req.owner.permissions[permission]) {
      return next(new ApiError(StatusCodes.FORBIDDEN, "You don't have permission to perform this action"));
    }
    return next();
  };
};
