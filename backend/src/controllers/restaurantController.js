import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { StatusCodes } from "http-status-codes";
import Restaurant from "../models/Restaurant.js";
import FoodItem from "../models/FoodItem.js";
import Order from "../models/Order.js";
import Feedback from "../models/Feedback.js";
import Review from "../models/Review.js";
import Notification from "../models/Notification.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { emitOrderUpdate, emitRestaurantNotification } from "../sockets/index.js";

const allowedStatuses = [
  "Placed",
  "Accepted",
  "Rejected",
  "Preparing",
  "Ready",
  "Picked Up",
  "Out for Delivery",
  "Delivered"
];

const trimText = (value) => String(value || "").trim();
const toNumber = (value, fallback = 0) => {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
};

const parseOfferDate = (value, { endOfDay = false } = {}) => {
  if (!value) return undefined;
  const raw = String(value);
  if (endOfDay && /^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return new Date(`${raw}T23:59:59.999Z`);
  }
  return new Date(value);
};

const sanitizeOffer = (offer) => {
  const title = trimText(offer?.title);
  if (!title) return null;
  const code = trimText(offer?.code).toUpperCase() || undefined;
  const description = trimText(offer?.description) || undefined;
  const campaignType = ["regular", "flash", "festival"].includes(offer?.campaignType)
    ? offer.campaignType
    : "regular";
  const discountType = ["percent", "flat", "delivery"].includes(offer?.discountType)
    ? offer.discountType
    : "percent";
  const discountValue = Math.max(0, toNumber(offer?.discountValue, 0));
  const minOrder = Math.max(0, toNumber(offer?.minOrder, 0));
  const startsAt = parseOfferDate(offer?.startsAt);
  const endsAt = parseOfferDate(offer?.endsAt, { endOfDay: true });
  const isActive = offer?.isActive !== false;

  if (startsAt && Number.isNaN(startsAt.getTime())) throw new ApiError(StatusCodes.BAD_REQUEST, "Invalid offer startsAt");
  if (endsAt && Number.isNaN(endsAt.getTime())) throw new ApiError(StatusCodes.BAD_REQUEST, "Invalid offer endsAt");
  if (startsAt && endsAt && startsAt.getTime() > endsAt.getTime()) {
    throw new ApiError(StatusCodes.BAD_REQUEST, "Offer start date must be before end date");
  }

  return {
    title,
    code,
    description,
    campaignType,
    discountType,
    discountValue,
    minOrder,
    startsAt,
    endsAt,
    isActive
  };
};

const sanitizeOffers = (offers) => {
  if (!Array.isArray(offers)) return undefined;
  return offers.map(sanitizeOffer).filter(Boolean);
};

const buildRestaurantPayload = (body = {}) => {
  const name = trimText(body.name);
  const address = trimText(body.address);
  const image = trimText(body.image);
  const description = trimText(body.description);
  const contactPhone = trimText(body.contactPhone);
  const cuisines = Array.isArray(body.cuisines)
    ? body.cuisines.map((entry) => trimText(entry)).filter(Boolean)
    : trimText(body.cuisines)
        .split(",")
        .map((entry) => trimText(entry))
        .filter(Boolean);

  if (!name) throw new ApiError(StatusCodes.BAD_REQUEST, "Restaurant name is required");
  if (!address) throw new ApiError(StatusCodes.BAD_REQUEST, "Restaurant address is required");

  const payload = {
    name,
    address,
    description: description || undefined,
    image: image || undefined,
    contactPhone: contactPhone || undefined,
    ownerName: trimText(body.ownerName) || undefined,
    ownerEmail: trimText(body.ownerEmail).toLowerCase() || undefined,
    city: trimText(body.city) || undefined,
    state: trimText(body.state) || undefined,
    pincode: trimText(body.pincode) || undefined,
    gstNumber: trimText(body.gstNumber) || undefined,
    fssaiNumber: trimText(body.fssaiNumber) || undefined,
    openingTime: trimText(body.openingTime) || undefined,
    closingTime: trimText(body.closingTime) || undefined,
    logoImage: trimText(body.logoImage) || undefined,
    bannerImage: trimText(body.bannerImage) || undefined,
    foodImages: Array.isArray(body.foodImages)
      ? body.foodImages.map((entry) => trimText(entry)).filter(Boolean)
      : trimText(body.foodImages)
          .split(",")
          .map((entry) => trimText(entry))
          .filter(Boolean),
    cuisines,
    avgDeliveryTime: Math.max(1, toNumber(body.avgDeliveryTime, 30)),
    minOrder: Math.max(0, toNumber(body.minOrder, 100)),
    deliveryRadiusKm: Math.max(1, toNumber(body.deliveryRadiusKm, 5)),
    averagePreparationTime: Math.max(1, toNumber(body.averagePreparationTime, 25)),
    isActive: body.isActive !== false
  };

  if (body.lat !== undefined) payload.lat = toNumber(body.lat, undefined);
  if (body.lng !== undefined) payload.lng = toNumber(body.lng, undefined);

  const offers = sanitizeOffers(body.offers);
  if (offers) payload.offers = offers;

  return payload;
};

const buildFoodItemPayload = (body = {}) => ({
  name: trimText(body.name),
  description: trimText(body.description) || undefined,
  image: trimText(body.image) || undefined,
  category: trimText(body.category) || undefined,
  price: Math.max(0, toNumber(body.price, 0)),
  discountPrice: Math.max(0, toNumber(body.discountPrice, 0)),
  cuisine: trimText(body.cuisine) || undefined,
  tasteTags: Array.isArray(body.tasteTags)
    ? body.tasteTags.map((entry) => trimText(entry)).filter(Boolean)
    : trimText(body.tasteTags)
        .split(",")
        .map((entry) => trimText(entry))
        .filter(Boolean),
  moodTags: Array.isArray(body.moodTags)
    ? body.moodTags.map((entry) => trimText(entry)).filter(Boolean)
    : trimText(body.moodTags)
        .split(",")
        .map((entry) => trimText(entry))
        .filter(Boolean),
  ingredients: Array.isArray(body.ingredients)
    ? body.ingredients.map((entry) => trimText(entry)).filter(Boolean)
    : trimText(body.ingredients)
        .split(",")
        .map((entry) => trimText(entry))
        .filter(Boolean),
  isVeg: Boolean(body.isVeg),
  isAvailable: body.isAvailable !== false,
  calories: Math.max(0, toNumber(body.calories, 0)),
  stockQuantity: Math.max(0, toNumber(body.stockQuantity, 0)),
  lowStockThreshold: Math.max(0, toNumber(body.lowStockThreshold, 5)),
  customization: body.customization || undefined
});

const createDailyBuckets = (days = 14) => {
  const now = new Date();
  const buckets = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(now);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - i);
    buckets.push({ date: d.toISOString().slice(0, 10), orders: 0, revenue: 0 });
  }
  return buckets;
};

const pushRestaurantNotification = async ({ restaurantId, type, title, message, metadata }) => {
  const notification = await Notification.create({
    restaurant: restaurantId,
    type,
    title,
    message,
    metadata
  });
  emitRestaurantNotification(String(restaurantId), notification);
  return notification;
};

const buildPortalLoginId = async (restaurant) => {
  const source = trimText(restaurant.name).toUpperCase().replace(/[^A-Z0-9]/g, "");
  const prefix = source.slice(0, 6) || "REST";
  const tail = String(restaurant._id).slice(-4).toUpperCase();
  let candidate = `${prefix}${tail}`;
  let index = 0;

  while (true) {
    const queryId = index === 0 ? candidate : `${candidate}${index}`;
    const conflict = await Restaurant.findOne({ portalLoginId: queryId, _id: { $ne: restaurant._id } }).select("_id");
    if (!conflict) return queryId;
    index += 1;
  }
};

export const generatePortalCredentialsForRestaurant = async (restaurant, { forceReset = false } = {}) => {
  if (restaurant.portalLoginId && restaurant.portalPasswordHash && !forceReset) {
    return {
      restaurantId: restaurant._id,
      restaurantName: restaurant.name,
      portalLoginId: restaurant.portalLoginId,
      generated: false
    };
  }

  const portalLoginId = restaurant.portalLoginId || await buildPortalLoginId(restaurant);
  const plainPassword = randomBytes(18).toString("base64url");
  const portalPasswordHash = await bcrypt.hash(plainPassword, 10);

  restaurant.portalLoginId = portalLoginId;
  restaurant.portalPasswordHash = portalPasswordHash;
  restaurant.portalAccessEnabled ??= true;
  await restaurant.save();

  return {
    restaurantId: restaurant._id,
    restaurantName: restaurant.name,
    portalLoginId,
    password: plainPassword,
    generated: true
  };
};

const findOwnerRestaurant = (req) => Restaurant.findOne({ _id: req.restaurantId, owner: req.user._id });

export const getRestaurantDashboard = asyncHandler(async (req, res) => {
  const restaurant = await findOwnerRestaurant(req);
  if (!restaurant) {
    return res.json({
      success: true,
      data: {
        restaurant: null,
        needsOnboarding: true,
        metrics: {
          menuCount: 0,
          activeOrders: 0,
          pendingOrders: 0,
          activeCustomers: 0,
          todayOrders: 0,
          totalRevenue: 0,
          totalSales: 0
        },
        charts: { dailyPerformance: [], statusBreakdown: [] }
      }
    });
  }

  const [menuCount, menuItems, activeOrders, pendingOrders, todayOrders, allOrders] = await Promise.all([
    FoodItem.countDocuments({ restaurant: restaurant._id }),
    FoodItem.find({ restaurant: restaurant._id }).select("name category"),
    Order.countDocuments({ restaurant: restaurant._id, status: { $nin: ["Delivered", "Rejected"] } }),
    Order.countDocuments({ restaurant: restaurant._id, status: { $in: ["Placed", "Accepted"] } }),
    Order.countDocuments({
      restaurant: restaurant._id,
      createdAt: { $gte: new Date(new Date().setHours(0, 0, 0, 0)) }
    }),
    Order.find({ restaurant: restaurant._id }).select("status total subtotal createdAt user items")
  ]);

  const deliveredOrders = allOrders.filter((order) => order.status === "Delivered");
  const totalRevenue = deliveredOrders.reduce((sum, order) => sum + Number(order.total || 0), 0);
  const totalSales = allOrders.reduce((sum, order) => sum + Number(order.subtotal || 0), 0);
  const activeCustomers = new Set(allOrders.map((order) => String(order.user || ""))).size;
  const todayDate = new Date().toISOString().slice(0, 10);
  const todayRevenue = deliveredOrders
    .filter((order) => new Date(order.createdAt).toISOString().slice(0, 10) === todayDate)
    .reduce((sum, order) => sum + Number(order.total || 0), 0);

  const bucketByDate = new Map(createDailyBuckets(14).map((entry) => [entry.date, entry]));
  allOrders.forEach((order) => {
    const dateKey = new Date(order.createdAt).toISOString().slice(0, 10);
    const bucket = bucketByDate.get(dateKey);
    if (!bucket) return;
    bucket.orders += 1;
    bucket.revenue += Number(order.total || 0);
  });

  const statusBreakdownMap = {};
  allOrders.forEach((order) => {
    statusBreakdownMap[order.status] = (statusBreakdownMap[order.status] || 0) + 1;
  });

  const monthlyRevenueMap = new Map();
  deliveredOrders.forEach((order) => {
    const key = new Date(order.createdAt).toISOString().slice(0, 7);
    monthlyRevenueMap.set(key, (monthlyRevenueMap.get(key) || 0) + Number(order.total || 0));
  });
  const revenueByMonth = Array.from(monthlyRevenueMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-6)
    .map(([month, revenue]) => ({ month, revenue }));

  const weekBuckets = createDailyBuckets(7).map((entry) => ({ date: entry.date, revenue: 0, orders: 0 }));
  const weekMap = new Map(weekBuckets.map((entry) => [entry.date, entry]));
  allOrders.forEach((order) => {
    const key = new Date(order.createdAt).toISOString().slice(0, 10);
    const bucket = weekMap.get(key);
    if (!bucket) return;
    bucket.orders += 1;
    bucket.revenue += Number(order.total || 0);
  });
  const weeklySales = Array.from(weekMap.values());

  const mostOrderedMap = {};
  allOrders.forEach((order) => {
    (order.items || []).forEach((item) => {
      const name = item.name || "Unknown";
      mostOrderedMap[name] = (mostOrderedMap[name] || 0) + Number(item.quantity || 0);
    });
  });
  const mostOrderedFoods = Object.entries(mostOrderedMap)
    .map(([name, quantity]) => ({ name, quantity }))
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 8);

  const categoryMap = {};
  menuItems.forEach((item) => {
    const category = item.category || "Uncategorized";
    categoryMap[category] = (categoryMap[category] || 0) + 1;
  });
  const categoryDistribution = Object.entries(categoryMap).map(([category, count]) => ({ category, count }));

  if (todayRevenue >= 5000) {
    const alreadyNotified = await Notification.findOne({
      restaurant: restaurant._id,
      type: "high_sales_day",
      "metadata.date": todayDate
    }).select("_id");
    if (!alreadyNotified) {
      await pushRestaurantNotification({
        restaurantId: restaurant._id,
        type: "high_sales_day",
        title: "High Sales Day",
        message: `Great job. Today's delivered revenue crossed ${todayRevenue.toFixed(0)}.`,
        metadata: { date: todayDate, revenue: todayRevenue }
      });
    }
  }

  res.json({
    success: true,
    data: {
      restaurant,
      needsOnboarding: false,
      metrics: { menuCount, activeOrders, pendingOrders, activeCustomers, todayOrders, totalRevenue, totalSales },
      charts: {
        dailyPerformance: Array.from(bucketByDate.values()),
        statusBreakdown: Object.entries(statusBreakdownMap).map(([status, count]) => ({ status, count })),
        revenueByMonth,
        weeklySales,
        orderTrend: Array.from(bucketByDate.values()).map((entry) => ({ date: entry.date, orders: entry.orders })),
        mostOrderedFoods,
        categoryDistribution
      }
    }
  });
});

export const upsertRestaurantProfile = asyncHandler(async (req, res) => {
  const payload = buildRestaurantPayload(req.body);
  const existing = await findOwnerRestaurant(req);

  let restaurant;
  let generatedPortalCredentials = null;
  if (existing) {
    Object.assign(existing, payload);
    restaurant = await existing.save();
  } else {
    restaurant = await Restaurant.create({ ...payload, owner: req.user._id });
    generatedPortalCredentials = await generatePortalCredentialsForRestaurant(restaurant, { forceReset: true });
  }

  const menuItems = Array.isArray(req.body.menuItems) ? req.body.menuItems : [];
  if (menuItems.length) {
    const prepared = menuItems
      .map((item) => ({
        name: trimText(item.name),
        description: trimText(item.description) || undefined,
        image: trimText(item.image) || undefined,
        category: trimText(item.category) || undefined,
        price: Math.max(0, toNumber(item.price, 0)),
        discountPrice: Math.max(0, toNumber(item.discountPrice, 0)),
        cuisine: trimText(item.cuisine) || undefined,
        isVeg: Boolean(item.isVeg),
        isAvailable: item.isAvailable !== false,
        ingredients: Array.isArray(item.ingredients)
          ? item.ingredients.map((entry) => trimText(entry)).filter(Boolean)
          : trimText(item.ingredients)
              .split(",")
              .map((entry) => trimText(entry))
              .filter(Boolean),
        calories: Math.max(0, toNumber(item.calories, 0)),
        stockQuantity: Math.max(0, toNumber(item.stockQuantity, 0)),
        lowStockThreshold: Math.max(0, toNumber(item.lowStockThreshold, 5)),
        restaurant: restaurant._id
      }))
      .filter((item) => item.name && item.price > 0);
    if (prepared.length) {
      await FoodItem.insertMany(prepared);
    }
  }

  res.json({
    success: true,
    restaurant,
    created: !existing,
    portalCredentials: generatedPortalCredentials
      ? {
          portalLoginId: generatedPortalCredentials.portalLoginId,
          password: generatedPortalCredentials.password
        }
      : undefined
  });
});

export const addRestaurantOffer = asyncHandler(async (req, res) => {
  const restaurant = await findOwnerRestaurant(req);
  if (!restaurant) throw new ApiError(StatusCodes.NOT_FOUND, "Restaurant profile missing");

  const offer = sanitizeOffer(req.body);
  if (!offer) throw new ApiError(StatusCodes.BAD_REQUEST, "Offer title is required");
  restaurant.offers = [...(restaurant.offers || []), offer];
  await restaurant.save();
  res.status(StatusCodes.CREATED).json({ success: true, offers: restaurant.offers });
});

export const updateRestaurantOffer = asyncHandler(async (req, res) => {
  const restaurant = await findOwnerRestaurant(req);
  if (!restaurant) throw new ApiError(StatusCodes.NOT_FOUND, "Restaurant profile missing");
  const offer = sanitizeOffer(req.body);
  if (!offer) throw new ApiError(StatusCodes.BAD_REQUEST, "Offer title is required");
  const offerId = String(req.params.offerId || "");
  restaurant.offers = (restaurant.offers || []).map((entry) =>
    String(entry._id) === offerId ? { ...entry.toObject(), ...offer } : entry
  );
  await restaurant.save();
  res.json({ success: true, offers: restaurant.offers });
});

export const deleteRestaurantOffer = asyncHandler(async (req, res) => {
  const restaurant = await findOwnerRestaurant(req);
  if (!restaurant) throw new ApiError(StatusCodes.NOT_FOUND, "Restaurant profile missing");
  const offerId = String(req.params.offerId || "");
  const before = restaurant.offers.length;
  restaurant.offers = (restaurant.offers || []).filter((entry) => String(entry._id) !== offerId);
  if (restaurant.offers.length === before) {
    throw new ApiError(StatusCodes.NOT_FOUND, "Offer not found");
  }
  await restaurant.save();
  res.json({ success: true, offers: restaurant.offers });
});

export const replaceRestaurantOffers = asyncHandler(async (req, res) => {
  const restaurant = await findOwnerRestaurant(req);
  if (!restaurant) throw new ApiError(StatusCodes.NOT_FOUND, "Restaurant profile missing");
  const offers = sanitizeOffers(req.body.offers);
  if (!offers) throw new ApiError(StatusCodes.BAD_REQUEST, "offers array is required");
  restaurant.offers = offers;
  await restaurant.save();
  res.json({ success: true, offers: restaurant.offers });
});

export const listRestaurantMenuItems = asyncHandler(async (req, res) => {
  const restaurant = await findOwnerRestaurant(req);
  if (!restaurant) throw new ApiError(StatusCodes.NOT_FOUND, "Restaurant profile missing");
  const items = await FoodItem.find({ restaurant: restaurant._id }).sort({ createdAt: -1 });
  res.json({ success: true, items });
});

export const addFoodItem = asyncHandler(async (req, res) => {
  const restaurant = await findOwnerRestaurant(req);
  if (!restaurant) throw new ApiError(StatusCodes.NOT_FOUND, "Please create restaurant profile first");
  const payload = buildFoodItemPayload(req.body);
  if (!payload.name || payload.price <= 0) {
    throw new ApiError(StatusCodes.BAD_REQUEST, "Food name and valid price are required");
  }
  const item = await FoodItem.create({ ...payload, restaurant: restaurant._id });
  if (
    Number.isFinite(Number(item.stockQuantity)) &&
    Number(item.stockQuantity) <= Number(item.lowStockThreshold || 0)
  ) {
    await pushRestaurantNotification({
      restaurantId: restaurant._id,
      type: "low_inventory",
      title: "Low Inventory Alert",
      message: `${item.name} stock is low (${item.stockQuantity})`,
      metadata: { foodItemId: item._id, stockQuantity: item.stockQuantity }
    });
  }
  res.status(StatusCodes.CREATED).json({ success: true, item });
});

export const updateFoodItem = asyncHandler(async (req, res) => {
  const restaurant = await findOwnerRestaurant(req);
  const item = await FoodItem.findById(req.params.foodItemId);
  if (!item || item.restaurant.toString() !== restaurant?._id.toString()) {
    throw new ApiError(StatusCodes.FORBIDDEN, "Not allowed");
  }
  Object.assign(item, buildFoodItemPayload({ ...item.toObject(), ...req.body }));
  await item.save();
  if (
    Number.isFinite(Number(item.stockQuantity)) &&
    Number(item.stockQuantity) <= Number(item.lowStockThreshold || 0)
  ) {
    await pushRestaurantNotification({
      restaurantId: restaurant._id,
      type: "low_inventory",
      title: "Low Inventory Alert",
      message: `${item.name} stock is low (${item.stockQuantity})`,
      metadata: { foodItemId: item._id, stockQuantity: item.stockQuantity }
    });
  }
  res.json({ success: true, item });
});

export const toggleFoodItemAvailability = asyncHandler(async (req, res) => {
  const restaurant = await findOwnerRestaurant(req);
  const item = await FoodItem.findById(req.params.foodItemId);
  if (!item || item.restaurant.toString() !== restaurant?._id.toString()) {
    throw new ApiError(StatusCodes.FORBIDDEN, "Not allowed");
  }
  item.isAvailable = !item.isAvailable;
  await item.save();
  res.json({ success: true, item });
});

export const deleteFoodItem = asyncHandler(async (req, res) => {
  const restaurant = await findOwnerRestaurant(req);
  const item = await FoodItem.findById(req.params.foodItemId);
  if (!item || item.restaurant.toString() !== restaurant?._id.toString()) {
    throw new ApiError(StatusCodes.FORBIDDEN, "Not allowed");
  }
  await item.deleteOne();
  res.json({ success: true, message: "Food item deleted" });
});

export const getRestaurantOrders = asyncHandler(async (req, res) => {
  const restaurant = await findOwnerRestaurant(req);
  if (!restaurant) throw new ApiError(StatusCodes.NOT_FOUND, "Restaurant profile missing");
  const orders = await Order.find({ restaurant: restaurant._id })
    .populate("user", "name phone")
    .sort({ createdAt: -1 });
  res.json({ success: true, orders });
});

export const getRestaurantFeedback = asyncHandler(async (req, res) => {
  const restaurant = await findOwnerRestaurant(req);
  if (!restaurant) {
    return res.json({ success: true, feedbacks: [] });
  }

  const feedbacks = await Feedback.find({ restaurant: restaurant._id })
    .populate("user", "name email")
    .populate("order", "status createdAt total")
    .sort({ createdAt: -1 });

  res.json({ success: true, feedbacks });
});

export const getRestaurantReviews = asyncHandler(async (req, res) => {
  const restaurant = await findOwnerRestaurant(req);
  if (!restaurant) throw new ApiError(StatusCodes.NOT_FOUND, "Restaurant profile missing");
  const reviews = await Review.find({ restaurant: restaurant._id })
    .populate("user", "name")
    .sort({ createdAt: -1 });

  const averageRating = reviews.length
    ? reviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) / reviews.length
    : 0;

  const byStar = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  reviews.forEach((review) => {
    const key = String(Math.max(1, Math.min(5, Math.round(Number(review.rating || 0)))));
    byStar[key] = (byStar[key] || 0) + 1;
  });

  res.json({
    success: true,
    reviews,
    analytics: {
      averageRating: Number(averageRating.toFixed(2)),
      totalReviews: reviews.length,
      byStar
    }
  });
});

export const replyToReview = asyncHandler(async (req, res) => {
  const restaurant = await findOwnerRestaurant(req);
  if (!restaurant) throw new ApiError(StatusCodes.NOT_FOUND, "Restaurant profile missing");

  const review = await Review.findById(req.params.reviewId);
  if (!review || review.restaurant?.toString() !== restaurant._id.toString()) {
    throw new ApiError(StatusCodes.NOT_FOUND, "Review not found");
  }

  const text = trimText(req.body.reply);
  if (!text) throw new ApiError(StatusCodes.BAD_REQUEST, "Reply text is required");
  review.reply = { text, at: new Date() };
  await review.save();
  res.json({ success: true, review });
});

export const getRestaurantNotifications = asyncHandler(async (req, res) => {
  const restaurant = await findOwnerRestaurant(req);
  if (!restaurant) throw new ApiError(StatusCodes.NOT_FOUND, "Restaurant profile missing");
  const notifications = await Notification.find({ restaurant: restaurant._id }).sort({ createdAt: -1 }).limit(100);
  res.json({ success: true, notifications });
});

export const markNotificationRead = asyncHandler(async (req, res) => {
  const restaurant = await findOwnerRestaurant(req);
  if (!restaurant) throw new ApiError(StatusCodes.NOT_FOUND, "Restaurant profile missing");
  const notification = await Notification.findById(req.params.notificationId);
  if (!notification || notification.restaurant.toString() !== restaurant._id.toString()) {
    throw new ApiError(StatusCodes.NOT_FOUND, "Notification not found");
  }
  notification.read = true;
  await notification.save();
  res.json({ success: true, notification });
});

export const updateOrderStatusByRestaurant = asyncHandler(async (req, res) => {
  const restaurant = await findOwnerRestaurant(req);
  const { status } = req.body;
  if (!allowedStatuses.includes(status)) throw new ApiError(StatusCodes.BAD_REQUEST, "Invalid status");

  const order = await Order.findById(req.params.orderId);
  if (!order || order.restaurant.toString() !== restaurant?._id.toString()) {
    throw new ApiError(StatusCodes.FORBIDDEN, "Not allowed");
  }

  if (order.status === "Rejected") throw new ApiError(409, "Rejected orders are closed");
  if (status === "Ready" && !order.deliveryPartner) {
    order.status = status;
    order.timeline.push({ status, at: new Date() });
    await order.save();
    emitOrderUpdate(order);
    return res.json({ success: true, order });
  }

  order.status = status;
  order.timeline.push({ status, at: new Date() });
  await order.save();
  emitOrderUpdate(order);

  res.json({ success: true, order });
});
