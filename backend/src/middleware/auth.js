import jwt from "jsonwebtoken";
import { StatusCodes } from "http-status-codes";
import User from "../models/User.js";
import { ApiError } from "../utils/ApiError.js";

export const auth = async (req, _res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return next(new ApiError(StatusCodes.UNAUTHORIZED, "Not authorized"));
  }

  const token = authHeader.split(" ")[1];
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(payload.id).select("-password");
    if (!req.user) {
      return next(new ApiError(StatusCodes.UNAUTHORIZED, "Invalid token"));
    }
    const email = String(req.user.email || "").toLowerCase();
    if (email.startsWith("dev.") && email.endsWith("@gokart.local")) {
      return next(new ApiError(StatusCodes.UNAUTHORIZED, "Invalid token"));
    }
    return next();
  } catch {
    return next(new ApiError(StatusCodes.UNAUTHORIZED, "Invalid token"));
  }
};

export const authorize =
  (...roles) =>
  (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new ApiError(StatusCodes.FORBIDDEN, "Forbidden"));
    }
    return next();
  };
