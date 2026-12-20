import { validateRequest } from "./middleware/validateRequest.js";
import express from "express";
import cors from "cors";
import morgan from "morgan";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import cookieParser from "cookie-parser";
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import restaurantRoutes from "./routes/restaurantRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import deliveryRoutes from "./routes/deliveryRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";
import publicRoutes from "./routes/publicRoutes.js";
import portalRoutes from "./routes/portalRoutes.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";

const app = express();
export const allowedOrigins = new Set([
  process.env.FRONTEND_URL,
  ...(process.env.NODE_ENV === "production" ? [] : ["http://localhost:5173", "http://127.0.0.1:5173"])
].filter(Boolean));

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.has(origin)) {
        callback(null, true);
        return;
      }

      callback(null, false);
    },
    credentials: true
  })
);
app.use(helmet());
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 500
  })
);
app.set("query parser", "simple");
app.use(morgan(":method :status :response-time ms", { skip: () => process.env.NODE_ENV === "test" }));
app.use((req, res, next) => {
  const origin = req.get("origin");
  if ((origin && !allowedOrigins.has(origin)) ||
      (!["GET", "HEAD", "OPTIONS"].includes(req.method) && !origin && req.get("X-GoKart") !== "1")) {
    return res.status(403).json({ message: "Untrusted request origin" });
  }
  next();
});
app.use(express.json({ limit: "5mb" }));
app.use(cookieParser());
app.use(validateRequest);
app.use(["/api/auth/login", "/api/auth/restaurant-login", "/api/auth/register", "/api/portal/login"],
  rateLimit({ windowMs: 15 * 60_000, limit: 15, skipSuccessfulRequests: true }));

app.get("/api/health", (_req, res) => {
  res.json({ success: true, message: "GoKart API is up" });
});

app.use("/api/auth", authRoutes);
app.use("/api/public", publicRoutes);
app.use("/api/user", userRoutes);
app.use("/api/restaurant", restaurantRoutes);
app.use("/api/portal", portalRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/delivery", deliveryRoutes);
app.use("/api/payment", paymentRoutes);
app.use("/api/ai", aiRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
