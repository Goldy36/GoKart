import { ApiError } from "../utils/ApiError.js";
import { StatusCodes } from "http-status-codes";

export const notFound = (req, res) => {
  res.status(StatusCodes.NOT_FOUND).json({
    success: false,
    message: "Route not found"
  });
};

export const errorHandler = (err, _req, res, _next) => {
  if (err instanceof ApiError && err.statusCode < 500)
    return res.status(err.statusCode).json({ success: false, message: err.message });
  if (err.name === "VersionError") return res.status(409).json({ success: false, message: "Record changed. Please refresh." });
  if (err.code === 11000) return res.status(409).json({ success: false, message: "Record already exists" });
  const invalid = ["CastError", "ValidationError"].includes(err.name) || err.status === 400;
  const status = invalid ? 400 : err.status === 413 ? 413 : 500;
  res.status(status).json({ success: false, message: status === 500 ? "Internal server error" : "Invalid request" });
};
