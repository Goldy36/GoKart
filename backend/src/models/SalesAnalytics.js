import mongoose from "mongoose";

const salesAnalyticsSchema = new mongoose.Schema(
  {
    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Restaurant",
      required: true,
      index: true
    },
    date: {
      type: Date,
      required: true,
      index: true
    },
    totalOrders: {
      type: Number,
      default: 0
    },
    completedOrders: {
      type: Number,
      default: 0
    },
    cancelledOrders: {
      type: Number,
      default: 0
    },
    totalRevenue: {
      type: Number,
      default: 0
    },
    averageOrderValue: {
      type: Number,
      default: 0
    },
    topSellingItems: [
      {
        foodItemId: mongoose.Schema.Types.ObjectId,
        name: String,
        quantity: Number,
        revenue: Number
      }
    ],
    peakOrderTimes: [
      {
        hour: Number,
        orderCount: Number
      }
    ],
    customerCount: {
      type: Number,
      default: 0
    },
    newCustomers: {
      type: Number,
      default: 0
    },
    averageRating: {
      type: Number,
      default: 0
    },
    totalReviews: {
      type: Number,
      default: 0
    },
    hourlyBreakdown: [
      {
        hour: Number,
        orders: Number,
        revenue: Number
      }
    ]
  },
  { timestamps: true }
);

// Compound index for efficient querying
salesAnalyticsSchema.index({ restaurant: 1, date: -1 });

export default mongoose.model("SalesAnalytics", salesAnalyticsSchema);
