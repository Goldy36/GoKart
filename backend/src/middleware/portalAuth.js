import Restaurant from "../models/Restaurant.js";
import { cookieName, readSession } from "../models/Session.js";
import { StatusCodes } from "http-status-codes";
import RestaurantOwner from "../models/RestaurantOwner.js";
import { ApiError } from "../utils/ApiError.js";

// Authenticate Restaurant Owner Portal
export const portalAuth = async (req, _res, next) => {
  try {
    const session = await readSession(req.cookies[cookieName]);
    if (session?.role !== "portal") return next(new ApiError(401, "Please sign in"));
    const owner = await RestaurantOwner.findOne({ _id: session.user, restaurant: session.restaurant });
    if (!owner) {
      return next(new ApiError(StatusCodes.UNAUTHORIZED, "Owner not found"));
    }

    if (!owner.isActive || !await Restaurant.exists({ _id: owner.restaurant, restaurantOwner: owner._id, portalAccessEnabled: true })) {
      return next(new ApiError(StatusCodes.FORBIDDEN, "Account is disabled"));
    }

    req.owner = owner;
    req.restaurantId = String(owner.restaurant);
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
