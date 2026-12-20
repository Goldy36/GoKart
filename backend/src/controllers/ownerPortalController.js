import { StatusCodes } from "http-status-codes";
import Order from "../models/Order.js";
import Restaurant from "../models/Restaurant.js";
import FoodItem from "../models/FoodItem.js";
import SalesAnalytics from "../models/SalesAnalytics.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";

// Get Restaurant Dashboard
export const getDashboard = asyncHandler(async (req, res, next) => {
  const restaurantId = req.restaurantId;

  const restaurant = await Restaurant.findById(restaurantId);
  if (!restaurant) {
    return next(new ApiError(StatusCodes.NOT_FOUND, "Restaurant not found"));
  }

  // Get today's date for comparison
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Get total and pending orders
  const pendingOrders = await Order.countDocuments({
    restaurant: restaurantId,
    status: { $in: ["Placed", "Accepted", "Preparing"] }
  });

  const completedOrders = await Order.countDocuments({
    restaurant: restaurantId,
    status: "Delivered"
  });

  const cancelledOrders = await Order.countDocuments({
    restaurant: restaurantId,
    status: { $in: ["Rejected", "Cancelled"] }
  });

  // Get today's revenue
  const todayOrders = await Order.find({
    restaurant: restaurantId,
    createdAt: { $gte: today },
    status: "Delivered"
  });

  let todayRevenue = 0;
  todayOrders.forEach(order => {
    todayRevenue += order.totalAmount || 0;
  });

  // Get this month's revenue
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);

  const thisMonthOrders = await Order.find({
    restaurant: restaurantId,
    createdAt: { $gte: monthStart },
    status: "Delivered"
  });

  let thisMonthRevenue = 0;
  thisMonthOrders.forEach(order => {
    thisMonthRevenue += order.totalAmount || 0;
  });

  // Get total customers
  const uniqueCustomers = await Order.distinct("user", {
    restaurant: restaurantId,
    status: "Delivered"
  });

  return res.status(StatusCodes.OK).json({
    success: true,
    dashboard: {
      restaurant: {
        id: restaurant._id,
        name: restaurant.name,
        image: restaurant.image,
        rating: restaurant.averageRating || 4.2,
        totalReviews: restaurant.totalReviews || 0,
        city: restaurant.city
      },
      statistics: {
        totalOrders: restaurant.totalOrders || 0,
        pendingOrders,
        completedOrders,
        cancelledOrders,
        totalRevenue: restaurant.totalLifetimeRevenue || 0,
        todayRevenue,
        thisMonthRevenue,
        thisWeekRevenue: restaurant.thisWeekRevenue || 0,
        customerCount: uniqueCustomers.length,
        averageRating: restaurant.averageRating || 4.2
      },
      recentOrders: todayOrders.slice(-5)
    }
  });
});

// Get Daily Sales Analytics
export const getDailySalesAnalytics = asyncHandler(async (req, res, next) => {
  const restaurantId = req.restaurantId;
  const { days = 30 } = req.query;

  const daysAgo = new Date();
  daysAgo.setDate(daysAgo.getDate() - parseInt(days));

  const analytics = await Order.aggregate([
    {
      $match: {
        restaurant: req.owner.restaurant,
        status: "Delivered",
        createdAt: { $gte: daysAgo }
      }
    },
    {
      $group: {
        _id: {
          $dateToString: { format: "%Y-%m-%d", date: "$createdAt" }
        },
        orders: { $sum: 1 },
        revenue: { $sum: "$totalAmount" },
        avgOrderValue: { $avg: "$totalAmount" }
      }
    },
    { $sort: { _id: 1 } }
  ]);

  return res.status(StatusCodes.OK).json({
    success: true,
    data: analytics
  });
});

// Get Weekly Sales Analytics
export const getWeeklySalesAnalytics = asyncHandler(async (req, res, next) => {
  const restaurantId = req.restaurantId;
  const { weeks = 12 } = req.query;

  const weeksAgo = new Date();
  weeksAgo.setDate(weeksAgo.getDate() - parseInt(weeks) * 7);

  const analytics = await Order.aggregate([
    {
      $match: {
        restaurant: req.owner.restaurant,
        status: "Delivered",
        createdAt: { $gte: weeksAgo }
      }
    },
    {
      $group: {
        _id: {
          $dateToString: { format: "%Y-W%V", date: "$createdAt" }
        },
        orders: { $sum: 1 },
        revenue: { $sum: "$totalAmount" },
        avgOrderValue: { $avg: "$totalAmount" }
      }
    },
    { $sort: { _id: 1 } }
  ]);

  return res.status(StatusCodes.OK).json({
    success: true,
    data: analytics
  });
});

// Get Monthly Sales Analytics
export const getMonthlySalesAnalytics = asyncHandler(async (req, res, next) => {
  const restaurantId = req.restaurantId;
  const { months = 12 } = req.query;

  const monthsAgo = new Date();
  monthsAgo.setMonth(monthsAgo.getMonth() - parseInt(months));

  const analytics = await Order.aggregate([
    {
      $match: {
        restaurant: req.owner.restaurant,
        status: "Delivered",
        createdAt: { $gte: monthsAgo }
      }
    },
    {
      $group: {
        _id: {
          $dateToString: { format: "%Y-%m", date: "$createdAt" }
        },
        orders: { $sum: 1 },
        revenue: { $sum: "$totalAmount" },
        avgOrderValue: { $avg: "$totalAmount" }
      }
    },
    { $sort: { _id: 1 } }
  ]);

  return res.status(StatusCodes.OK).json({
    success: true,
    data: analytics
  });
});

// Get Top Selling Items
export const getTopSellingItems = asyncHandler(async (req, res, next) => {
  const restaurantId = req.restaurantId;
  const { limit = 10 } = req.query;

  const topItems = await Order.aggregate([
    {
      $match: {
        restaurant: req.owner.restaurant,
        status: "Delivered"
      }
    },
    { $unwind: "$items" },
    {
      $group: {
        _id: "$items.foodItem",
        name: { $first: "$items.name" },
        quantity: { $sum: "$items.quantity" },
        revenue: { $sum: { $multiply: ["$items.quantity", "$items.price"] } },
        avgRating: { $avg: "$items.rating" }
      }
    },
    { $sort: { quantity: -1 } },
    { $limit: parseInt(limit) }
  ]);

  return res.status(StatusCodes.OK).json({
    success: true,
    data: topItems
  });
});

// Get Peak Order Times
export const getPeakOrderTimes = asyncHandler(async (req, res, next) => {
  const restaurantId = req.restaurantId;

  const peakTimes = await Order.aggregate([
    {
      $match: {
        restaurant: req.owner.restaurant,
        status: "Delivered"
      }
    },
    {
      $group: {
        _id: {
          $hour: "$createdAt"
        },
        orders: { $sum: 1 },
        revenue: { $sum: "$totalAmount" }
      }
    },
    { $sort: { _id: 1 } }
  ]);

  return res.status(StatusCodes.OK).json({
    success: true,
    data: peakTimes
  });
});

// Get Orders with filtering
export const getOrders = asyncHandler(async (req, res, next) => {
  const restaurantId = req.restaurantId;
  const { status, startDate, endDate, limit = 20, page = 1, search } = req.query;

  const query = { restaurant: restaurantId };

  if (status) {
    query.status = status;
  }

  if (startDate && endDate) {
    query.createdAt = {
      $gte: new Date(startDate),
      $lte: new Date(endDate)
    };
  }

  const skip = (parseInt(page) - 1) * parseInt(limit);

  const orders = await Order.find(query)
    .populate("user", "name email phone")
    .populate("items.foodItem", "name price")
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(parseInt(limit));

  const total = await Order.countDocuments(query);

  return res.status(StatusCodes.OK).json({
    success: true,
    data: orders,
    pagination: {
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit))
    }
  });
});

// Update Order Status
export const updateOrderStatus = asyncHandler(async (req, res, next) => {
  const { orderId } = req.params;
  const { status } = req.body;
  const restaurantId = req.restaurantId;

  const validStatuses = [
    "Placed",
    "Accepted",
    "Rejected",
    "Preparing",
    "Ready",
    "Picked Up",
    "Out for Delivery",
    "Delivered",
    "Cancelled"
  ];

  if (!validStatuses.includes(status)) {
    return next(new ApiError(StatusCodes.BAD_REQUEST, "Invalid status"));
  }

  const order = await Order.findById(orderId);
  if (!order) {
    return next(new ApiError(StatusCodes.NOT_FOUND, "Order not found"));
  }

  if (order.restaurant.toString() !== restaurantId) {
    return next(new ApiError(StatusCodes.FORBIDDEN, "Unauthorized"));
  }

  if (order.status === "Rejected") throw new ApiError(409, "Rejected orders are closed");
  order.status = status;
  if (!order.timeline) order.timeline = [];
  order.timeline.push({ status, at: new Date() });
  await order.save();

  return res.status(StatusCodes.OK).json({
    success: true,
    message: "Order status updated",
    order
  });
});

// Get Menu Items
export const getMenuItems = asyncHandler(async (req, res, next) => {
  const restaurantId = req.restaurantId;

  const foodItems = await FoodItem.find({ restaurant: restaurantId });

  return res.status(StatusCodes.OK).json({
    success: true,
    data: foodItems
  });
});

// Add Menu Item
export const addMenuItem = asyncHandler(async (req, res, next) => {
  const restaurantId = req.restaurantId;
  const {
    name,
    description,
    price,
    category,
    image,
    isVeg,
    isAvailable,
    customization
  } = req.body;

  if (!name || !price) {
    return next(new ApiError(StatusCodes.BAD_REQUEST, "Name and price are required"));
  }

  const foodItem = new FoodItem({
    restaurant: restaurantId,
    name,
    description,
    price,
    category,
    image,
    isVeg: isVeg || false,
    isAvailable: isAvailable !== false,
    customization
  });

  await foodItem.save();

  return res.status(StatusCodes.CREATED).json({
    success: true,
    message: "Food item added",
    data: foodItem
  });
});

// Update Menu Item
export const updateMenuItem = asyncHandler(async (req, res, next) => {
  const { itemId } = req.params;
  const restaurantId = req.restaurantId;
  const editable = ["name", "description", "price", "category", "image", "isVeg", "isAvailable", "customization"];
  const updateData = Object.fromEntries(editable.filter(key => Object.hasOwn(req.body, key)).map(key => [key, req.body[key]]));

  const foodItem = await FoodItem.findById(itemId);
  if (!foodItem) {
    return next(new ApiError(StatusCodes.NOT_FOUND, "Food item not found"));
  }

  if (foodItem.restaurant.toString() !== restaurantId) {
    return next(new ApiError(StatusCodes.FORBIDDEN, "Unauthorized"));
  }

  Object.assign(foodItem, updateData);
  await foodItem.save();

  return res.status(StatusCodes.OK).json({
    success: true,
    message: "Food item updated",
    data: foodItem
  });
});

// Delete Menu Item
export const deleteMenuItem = asyncHandler(async (req, res, next) => {
  const { itemId } = req.params;
  const restaurantId = req.restaurantId;

  const foodItem = await FoodItem.findById(itemId);
  if (!foodItem) {
    return next(new ApiError(StatusCodes.NOT_FOUND, "Food item not found"));
  }

  if (foodItem.restaurant.toString() !== restaurantId) {
    return next(new ApiError(StatusCodes.FORBIDDEN, "Unauthorized"));
  }

  await FoodItem.deleteOne({ _id: itemId });

  return res.status(StatusCodes.OK).json({
    success: true,
    message: "Food item deleted"
  });
});

// Toggle Food Item Availability
export const toggleItemAvailability = asyncHandler(async (req, res, next) => {
  const { itemId } = req.params;
  const restaurantId = req.restaurantId;

  const foodItem = await FoodItem.findById(itemId);
  if (!foodItem) {
    return next(new ApiError(StatusCodes.NOT_FOUND, "Food item not found"));
  }

  if (foodItem.restaurant.toString() !== restaurantId) {
    return next(new ApiError(StatusCodes.FORBIDDEN, "Unauthorized"));
  }

  foodItem.isAvailable = !foodItem.isAvailable;
  await foodItem.save();

  return res.status(StatusCodes.OK).json({
    success: true,
    message: "Availability toggled",
    data: foodItem
  });
});
