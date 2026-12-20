import { ApiError } from "../utils/ApiError.js";

function validate(value, depth = 0) {
  if (depth > 12) throw new ApiError(400, "Request nesting limit exceeded");
  if (!value || typeof value !== "object") return;
  for (const [key, field] of Object.entries(value)) {
    if (/^\$|\.|^(?:__proto__|prototype|constructor)$/.test(key))
      throw new ApiError(400, "Invalid request field");
    if (["name", "fullName", "ownerName"].includes(key) &&
        (typeof field !== "string" || field.length > 80 || /[<>\x00-\x1f\x7f]/.test(field)))
      throw new ApiError(400, "Use plain text for names");
    if (/^(?:email|loginId|password|restaurantLoginId|newPassword|currentPassword|confirmPassword)$/.test(key)
        && typeof field !== "string") throw new ApiError(400, "Invalid account field");
    if (/^(?:foodItemId|restaurantId|orderId|addressId)$/.test(key) && field !== "" &&
        (typeof field !== "string" || !/^[a-f0-9]{24}$/i.test(field))) throw new ApiError(400, "Invalid ID");
    validate(field, depth + 1);
  }
}

export function validateRequest(req, res, next) {
  res.set("Cache-Control", "no-store");
  if (Array.isArray(req.body) || Object.values(req.query).some(v => typeof v !== "string"))
    throw new ApiError(400, "Invalid request");
  validate(req.body);
  validate(req.query);
  next();
}

export const onlyFields = (...allowed) => (req, _res, next) => {
  if (Object.keys(req.body).some(key => !allowed.includes(key)))
    throw new ApiError(400, "Unexpected request field");
  next();
};
