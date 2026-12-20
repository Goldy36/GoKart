import mongoose from "mongoose";

const offerSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    code: { type: String, trim: true, uppercase: true },
    description: { type: String, trim: true },
    campaignType: { type: String, enum: ["regular", "flash", "festival"], default: "regular" },
    discountType: { type: String, enum: ["percent", "flat", "delivery"], default: "percent" },
    discountValue: { type: Number, default: 0 },
    minOrder: { type: Number, default: 0 },
    startsAt: Date,
    endsAt: Date,
    isActive: { type: Boolean, default: true }
  },
  { _id: true }
);

const restaurantSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    restaurantOwner: { type: mongoose.Schema.Types.ObjectId, ref: "RestaurantOwner" },
    portalLoginId: { type: String, unique: true, sparse: true, uppercase: true, trim: true },
    listingPaused: { type: Boolean, default: false },
    portalPasswordHash: { type: String, select: false },
    portalAccessEnabled: { type: Boolean, default: true },
    name: { type: String, required: true },
    description: String,
    image: String,
    cuisines: [String],
    rating: { type: Number, default: 4.2 },
    avgDeliveryTime: { type: Number, default: 35 },
    minOrder: { type: Number, default: 100 },
    isActive: { type: Boolean, default: true },
    address: { type: String, required: true },
    city: String,
    state: String,
    pincode: String,
    lat: Number,
    lng: Number,
    contactPhone: String,
    ownerName: String,
    ownerEmail: String,
    gstNumber: String,
    fssaiNumber: String,
    openingTime: String,
    closingTime: String,
    deliveryRadiusKm: Number,
    averagePreparationTime: Number,
    logoImage: String,
    bannerImage: String,
    foodImages: [String],
    offers: [offerSchema],
    // Analytics & Statistics
    totalLifetimeRevenue: { type: Number, default: 0 },
    thisMonthRevenue: { type: Number, default: 0 },
    thisWeekRevenue: { type: Number, default: 0 },
    todayRevenue: { type: Number, default: 0 },
    totalOrders: { type: Number, default: 0 },
    completedOrders: { type: Number, default: 0 },
    cancelledOrders: { type: Number, default: 0 },
    totalCustomers: { type: Number, default: 0 },
    averageRating: { type: Number, default: 4.2 },
    totalReviews: { type: Number, default: 0 },
    lastAnalyticsUpdate: Date
  },
  { timestamps: true, toJSON: { transform: (_doc, ret) => { delete ret.portalPasswordHash; } } }
);

restaurantSchema.statics.visibleFilter = function () {
  return { isActive: true, listingPaused: { $ne: true } };
};

export default mongoose.model("Restaurant", restaurantSchema);
