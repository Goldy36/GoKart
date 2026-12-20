import { StatusCodes } from "http-status-codes";
import { resolveSession, cookieName } from "../models/Session.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const auth = asyncHandler(async (req, _res, next) => {
  const identity = await resolveSession(req.cookies[cookieName]);
  if (!identity) throw new ApiError(401, "Please sign in");
  req.user = identity.user;
  req.restaurantId = identity.session.restaurant;
  next();
});

export const authorize =
  (...roles) =>
  (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new ApiError(StatusCodes.FORBIDDEN, "Forbidden"));
    }
    return next();
  };
