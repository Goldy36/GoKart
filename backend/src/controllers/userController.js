import { StatusCodes } from "http-status-codes";
import User from "../models/User.js";
import Restaurant from "../models/Restaurant.js";
import FoodItem from "../models/FoodItem.js";
import Cart from "../models/Cart.js";
import Order from "../models/Order.js";
import Review from "../models/Review.js";
import Feedback from "../models/Feedback.js";
import Notification from "../models/Notification.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { emitRestaurantNewOrder, emitOrderUpdate, emitRestaurantNotification } from "../sockets/index.js";
import { estimateDelivery } from "../utils/deliveryEstimate.js";

const PROMO_RULES = {
  WELCOME50: {
    code: "WELCOME50",
    label: "Flat Rs 50 off on orders above Rs 299",
    minSubtotal: 299,
    type: "flat",
    value: 50,
    expiresAt: "2027-12-31T23:59:59.000Z"
  },
  SAVE10: {
    code: "SAVE10",
    label: "10% off up to Rs 150 on orders above Rs 400",
    minSubtotal: 400,
    type: "percent",
    value: 10,
    maxDiscount: 150,
    expiresAt: "2027-12-31T23:59:59.000Z"
  },
  FREESHIP: {
    code: "FREESHIP",
    label: "Free delivery on orders above Rs 199",
    minSubtotal: 199,
    type: "delivery",
    value: 0,
    expiresAt: "2027-12-31T23:59:59.000Z"
  }
};

const publicRestaurantFields = "name description image cuisines rating avgDeliveryTime minOrder isActive address city state pincode lat lng openingTime closingTime deliveryRadiusKm averagePreparationTime logoImage bannerImage foodImages offers";
const literalSearch = value => value.slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function validateCart(cart) {
  const ids = new Set();
  for (const { foodItem, quantity } of cart.items) {
    if (!foodItem?.isAvailable || !Number.isFinite(foodItem.price) || foodItem.price < 0.01 ||
        !Number.isSafeInteger(quantity) || quantity < 1 || quantity > 20 || ids.has(String(foodItem._id))) {
      throw new ApiError(400, "Invalid quantity, price or unavailable item. Please update your cart.");
    }
    ids.add(String(foodItem._id));
  }
}

const normalizePromoCode = (value) => String(value || "").trim().toUpperCase();
const trimText = (value) => String(value || "").trim();
const isOfferCurrentlyActive = (offer, now = Date.now()) => {
  if (!offer || offer.isActive === false) return false;
  if (offer.startsAt && new Date(offer.startsAt).getTime() > now) return false;
  if (offer.endsAt && new Date(offer.endsAt).getTime() < now) return false;
  return true;
};

const getActiveRestaurantOffers = (restaurant) =>
  (restaurant?.offers || []).filter((offer) => isOfferCurrentlyActive(offer));

const getOfferDiscount = ({ offer, subtotal }) => {
  if (subtotal < Number(offer.minOrder || 0)) return 0;
  if (offer.discountType === "flat") return Math.min(Number(offer.discountValue || 0), subtotal);
  if (offer.discountType === "delivery") return 0;
  return Math.min(Math.round((subtotal * Number(offer.discountValue || 0)) / 100), subtotal);
};
const MAX_AVATAR_BYTES = 10 * 1024 * 1024;
const MAX_BASE64_AVATAR_CHARS = Math.ceil((MAX_AVATAR_BYTES * 4) / 3) + 2048;
const trimOptionalText = (value) => {
  const trimmed = trimText(value);
  return trimmed || undefined;
};
const parseOptionalNumber = (value) => {
  if (value === "" || value === undefined || value === null) return undefined;
  const num = Number(value);
  return Number.isFinite(num) ? num : undefined;
};
const toRatingValue = (value) => {
  const rating = Number(value);
  return Number.isFinite(rating) ? rating : NaN;
};
const hasDefinedValues = (value) =>
  Boolean(value && typeof value === "object" && Object.values(value).some((entry) => entry !== undefined));

const sanitizePermanentAddress = (value) => {
  if (!value || typeof value !== "object") return undefined;
  const payload = {
    line1: trimOptionalText(value.line1),
    line2: trimOptionalText(value.line2),
    landmark: trimOptionalText(value.landmark),
    city: trimOptionalText(value.city),
    state: trimOptionalText(value.state),
    country: trimOptionalText(value.country),
    zipCode: trimOptionalText(value.zipCode)
  };
  if (!hasDefinedValues(payload)) return undefined;
  return { ...payload, country: payload.country || "India" };
};

const sanitizeWorkDetails = (value) => {
  if (!value || typeof value !== "object") return undefined;
  const payload = {
    companyName: trimOptionalText(value.companyName),
    jobTitle: trimOptionalText(value.jobTitle),
    department: trimOptionalText(value.department),
    workEmail: trimOptionalText(value.workEmail),
    workPhone: trimOptionalText(value.workPhone),
    officeAddress: trimOptionalText(value.officeAddress),
    experienceYears: parseOptionalNumber(value.experienceYears)
  };
  return hasDefinedValues(payload) ? payload : undefined;
};

const TOPPING_PRESETS = [
  {
    keywords: ["pizza"],
    options: [
      { name: "Extra Cheese", price: 40, maxQuantity: 3 },
      { name: "Olives", price: 30, maxQuantity: 3 },
      { name: "Mushrooms", price: 35, maxQuantity: 3 },
      { name: "Jalapenos", price: 25, maxQuantity: 3 }
    ]
  },
  {
    keywords: ["burger"],
    options: [
      { name: "Cheese", price: 25, maxQuantity: 3 },
      { name: "Fries", price: 45, maxQuantity: 2 },
      { name: "Extra Sauce", price: 20, maxQuantity: 3 }
    ]
  },
  {
    keywords: ["sandwich", "sub", "wrap", "roll"],
    options: [
      { name: "Cheese", price: 20, maxQuantity: 3 },
      { name: "Extra Sauce", price: 15, maxQuantity: 3 },
      { name: "Jalapenos", price: 20, maxQuantity: 3 }
    ]
  },
  {
    keywords: ["pasta", "noodle"],
    options: [
      { name: "Extra Cheese", price: 35, maxQuantity: 3 },
      { name: "Mushrooms", price: 30, maxQuantity: 3 },
      { name: "Olives", price: 25, maxQuantity: 3 }
    ]
  }
];

const normalizeToppingOptions = (options = []) =>
  options
    .map((option) => {
      const name = trimText(option?.name);
      const price = Number(option?.price ?? 0);
      const maxQuantity = Number(option?.maxQuantity ?? 3);
      if (!name) return null;
      return {
        name,
        key: name.toLowerCase(),
        price: Number.isFinite(price) && price >= 0 ? price : 0,
        maxQuantity: Number.isInteger(maxQuantity) && maxQuantity > 0 ? maxQuantity : 3
      };
    })
    .filter(Boolean);

const resolveFoodItemToppingOptions = (foodItem) => {
  if (!foodItem) return [];
  if (foodItem?.customization?.allowToppings === false) return [];

  const configured = normalizeToppingOptions(foodItem?.customization?.toppingOptions || []);
  if (configured.length) return configured;

  const source = `${foodItem.name || ""} ${foodItem.cuisine || ""}`.toLowerCase();
  const preset = TOPPING_PRESETS.find((group) => group.keywords.some((keyword) => source.includes(keyword)));
  return preset ? normalizeToppingOptions(preset.options) : [];
};

const sanitizeOrderItemCustomization = ({
  rawCustomization,
  itemName,
  toppingOptions,
  allowSpecialInstructions
}) => {
  if (rawCustomization === undefined || rawCustomization === null) return undefined;
  if (typeof rawCustomization !== "object" || Array.isArray(rawCustomization)) {
    throw new ApiError(StatusCodes.BAD_REQUEST, `Invalid customization format for ${itemName}`);
  }

  if (Object.keys(rawCustomization).some(key => !["foodItemId", "toppings", "specialInstructions"].includes(key)))
    throw new ApiError(400, "Unexpected customization field");
  const hasToppingsField = Object.prototype.hasOwnProperty.call(rawCustomization, "toppings");
  const hasInstructionsField = Object.prototype.hasOwnProperty.call(rawCustomization, "specialInstructions");
  const isApplicable = toppingOptions.length > 0;

  if (!isApplicable && (hasToppingsField || hasInstructionsField)) {
    throw new ApiError(StatusCodes.BAD_REQUEST, `Customizations are not available for ${itemName}`);
  }

  if (!isApplicable) return undefined;

  const allowedMap = new Map(toppingOptions.map((option) => [option.key, option]));
  const toppingInput = rawCustomization.toppings;
  if (toppingInput !== undefined && !Array.isArray(toppingInput)) {
    throw new ApiError(StatusCodes.BAD_REQUEST, `Toppings must be an array for ${itemName}`);
  }

  const aggregated = new Map();
  for (const topping of toppingInput || []) {
    if (!topping || typeof topping.name !== "string" || Object.keys(topping).some(key => !["name", "quantity"].includes(key)))
      throw new ApiError(400, "Invalid topping");
    const name = trimText(topping.name);
    if (!name) continue;
    const key = name.toLowerCase();
    const allowed = allowedMap.get(key);
    if (!allowed) {
      throw new ApiError(StatusCodes.BAD_REQUEST, `${name} topping is not available for ${itemName}`);
    }
    const quantity = topping?.quantity === undefined ? 1 : topping.quantity;
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > allowed.maxQuantity) {
      throw new ApiError(
        StatusCodes.BAD_REQUEST,
        `${allowed.name} quantity must be between 1 and ${allowed.maxQuantity} for ${itemName}`
      );
    }
    const current = aggregated.get(key) || { name: allowed.name, quantity: 0 };
    current.quantity += quantity;
    if (current.quantity > allowed.maxQuantity) {
      throw new ApiError(
        StatusCodes.BAD_REQUEST,
        `${allowed.name} quantity cannot exceed ${allowed.maxQuantity} for ${itemName}`
      );
    }
    aggregated.set(key, current);
  }

  const specialInstructionsRaw = trimText(rawCustomization.specialInstructions);
  if (specialInstructionsRaw && !allowSpecialInstructions) {
    throw new ApiError(StatusCodes.BAD_REQUEST, `Special instructions are not available for ${itemName}`);
  }
  if (specialInstructionsRaw.length > 250) {
    throw new ApiError(StatusCodes.BAD_REQUEST, `Special instructions are too long for ${itemName}`);
  }

  const toppings = Array.from(aggregated.entries()).map(([key, value]) => {
    const allowed = allowedMap.get(key);
    const unitPrice = Number(allowed?.price || 0);
    return {
      name: value.name,
      quantity: value.quantity,
      unitPrice,
      totalPrice: unitPrice * value.quantity
    };
  });
  if (!toppings.length && !specialInstructionsRaw) return undefined;

  return {
    toppings,
    specialInstructions: specialInstructionsRaw || undefined,
    addOnTotal: toppings.reduce((sum, topping) => sum + Number(topping.totalPrice || 0), 0)
  };
};

const computeOrderPricing = ({ subtotal, promoCode, restaurant }) => {
  const baseDeliveryFee = subtotal > 399 ? 0 : 39;
  const taxes = Math.round(subtotal * 0.05);
  const normalizedCode = normalizePromoCode(promoCode);
  const restaurantOffers = getActiveRestaurantOffers(restaurant);

  let deliveryFee = baseDeliveryFee;
  let discount = 0;
  let promo = null;

  if (normalizedCode) {
    const offer = restaurantOffers.find((entry) => normalizePromoCode(entry.code) === normalizedCode);
    const rule = offer || PROMO_RULES[normalizedCode];
    if (!rule) {
      throw new ApiError(StatusCodes.BAD_REQUEST, "Invalid promo code");
    }

    if (offer ? !isOfferCurrentlyActive(offer) : new Date(rule.expiresAt).getTime() < Date.now()) {
      throw new ApiError(StatusCodes.BAD_REQUEST, "Promo code expired");
    }

    const minSubtotal = Number(offer?.minOrder ?? rule.minSubtotal ?? 0);
    if (subtotal < minSubtotal) {
      throw new ApiError(
        StatusCodes.BAD_REQUEST,
        `Promo requires minimum subtotal of Rs ${minSubtotal}`
      );
    }

    if (offer) {
      discount = getOfferDiscount({ offer, subtotal, baseDeliveryFee });
      if (offer.discountType === "delivery") deliveryFee = 0;
    } else if (rule.type === "flat") {
      discount = Math.min(Number(rule.value || 0), subtotal);
    } else if (rule.type === "percent") {
      discount = Math.round((subtotal * Number(rule.value || 0)) / 100);
      if (rule.maxDiscount) {
        discount = Math.min(discount, Number(rule.maxDiscount));
      }
    } else if (rule.type === "delivery") {
      discount = 0;
      deliveryFee = 0;
    }

    promo = {
      code: offer?.code || rule.code,
      label: offer?.description || offer?.title || rule.label,
      savings: discount + baseDeliveryFee - deliveryFee
    };
  } else {
    const automaticOffer = restaurantOffers.find((offer) => !normalizePromoCode(offer.code));
    if (automaticOffer && subtotal >= Number(automaticOffer.minOrder || 0)) {
      discount = getOfferDiscount({ offer: automaticOffer, subtotal, baseDeliveryFee });
      if (automaticOffer.discountType === "delivery") deliveryFee = 0;
      if (discount > 0 || automaticOffer.discountType === "delivery") {
        promo = {
          code: null,
          label: automaticOffer.description || automaticOffer.title,
          savings: discount + baseDeliveryFee - deliveryFee
        };
      }
    }
  }

  const total = Math.round((subtotal + deliveryFee + taxes - discount) * 100) / 100;
  if (![subtotal, deliveryFee, taxes, discount, total].every(n => Number.isFinite(n) && n >= 0)
      || subtotal <= 0 || total <= 0 || !Number.isSafeInteger(Math.round(total * 100))) {
    throw new ApiError(400, "Invalid order amount");
  }
  return {
    subtotal,
    deliveryFee,
    taxes,
    discount,
    total,
    promo
  };
};

export const updateProfile = asyncHandler(async (req, res) => {
  const name = trimText(req.body.name);
  const email = trimText(req.body.email).toLowerCase();
  const phone = trimText(req.body.phone);
  const avatar = trimText(req.body.avatar);
  const bio = trimOptionalText(req.body.bio);
  const gender = trimOptionalText(req.body.gender);
  const dateOfBirthRaw = trimOptionalText(req.body.dateOfBirth);
  const permanentAddress = sanitizePermanentAddress(req.body.permanentAddress);
  const work = sanitizeWorkDetails(req.body.work);

  if (!name || name.length < 2) {
    throw new ApiError(StatusCodes.BAD_REQUEST, "Name must be at least 2 characters");
  }
  if (!email) {
    throw new ApiError(StatusCodes.BAD_REQUEST, "Email is required");
  }
  if (!/^\S+@\S+\.\S+$/.test(email)) {
    throw new ApiError(StatusCodes.BAD_REQUEST, "Invalid email");
  }

  const existingEmailUser = await User.findOne({ email, _id: { $ne: req.user._id } }).select("_id");
  if (existingEmailUser) {
    throw new ApiError(StatusCodes.CONFLICT, "Email is already in use");
  }

  if (phone && !/^\+?[0-9\s-]{7,15}$/.test(phone)) {
    throw new ApiError(StatusCodes.BAD_REQUEST, "Phone must be 7-15 digits");
  }

  if (avatar && !/^https?:\/\/|^data:image\/[a-zA-Z]+;base64,/.test(avatar)) {
    throw new ApiError(StatusCodes.BAD_REQUEST, "Avatar must be an image URL or base64 image data");
  }

  if (avatar && avatar.length > MAX_BASE64_AVATAR_CHARS) {
    throw new ApiError(StatusCodes.BAD_REQUEST, "Avatar image must be 10MB or smaller");
  }

  const allowedGenders = ["male", "female", "other", "prefer_not_to_say"];
  if (gender && !allowedGenders.includes(gender)) {
    throw new ApiError(StatusCodes.BAD_REQUEST, "Invalid gender value");
  }

  let dateOfBirth;
  if (dateOfBirthRaw) {
    const parsed = new Date(dateOfBirthRaw);
    if (Number.isNaN(parsed.getTime())) {
      throw new ApiError(StatusCodes.BAD_REQUEST, "Invalid date of birth");
    }
    if (parsed.getTime() > Date.now()) {
      throw new ApiError(StatusCodes.BAD_REQUEST, "Date of birth cannot be in the future");
    }
    dateOfBirth = parsed;
  }

  if (permanentAddress?.zipCode && !/^[A-Za-z0-9-\s]{4,10}$/.test(permanentAddress.zipCode)) {
    throw new ApiError(StatusCodes.BAD_REQUEST, "Permanent address zip code format is invalid");
  }

  if (work?.workEmail && !/^\S+@\S+\.\S+$/.test(work.workEmail)) {
    throw new ApiError(StatusCodes.BAD_REQUEST, "Invalid work email");
  }

  if (work?.workPhone && !/^\+?[0-9\s-]{7,15}$/.test(work.workPhone)) {
    throw new ApiError(StatusCodes.BAD_REQUEST, "Work phone must be 7-15 digits");
  }

  if (
    work?.experienceYears !== undefined &&
    (work.experienceYears < 0 || work.experienceYears > 80)
  ) {
    throw new ApiError(StatusCodes.BAD_REQUEST, "Experience must be between 0 and 80 years");
  }

  const profile = {
    bio,
    gender,
    dateOfBirth,
    permanentAddress,
    work
  };

  const profileFieldsProvided = ["bio", "gender", "dateOfBirth", "permanentAddress", "work"].some((key) =>
    Object.prototype.hasOwnProperty.call(req.body, key)
  );

  const updateDoc = {
    $set: {
      name,
      email,
      phone: phone || undefined,
      avatar: avatar || undefined
    }
  };

  if (profileFieldsProvided) {
    if (hasDefinedValues(profile)) updateDoc.$set.profile = profile;
    else updateDoc.$unset = { profile: "" };
  }

  // Keep a default delivery address in sync with permanent address so it is visible and usable across app.
  if (
    permanentAddress?.line1 &&
    permanentAddress?.city &&
    permanentAddress?.state &&
    permanentAddress?.zipCode
  ) {
    const syncedAddress = {
      label: "Home",
      line1: permanentAddress.line1,
      city: permanentAddress.city,
      state: permanentAddress.state,
      zipCode: permanentAddress.zipCode
    };
    updateDoc.$set["addresses.0"] = syncedAddress;
  }

  const updated = await User.findByIdAndUpdate(req.user._id, updateDoc, { new: true, runValidators: true }).select("-password");

  res.json({ success: true, user: updated });
});

export const addAddress = asyncHandler(async (req, res) => {
  const payload = {
    label: trimText(req.body.label) || "Home",
    line1: trimText(req.body.line1),
    city: trimText(req.body.city),
    state: trimText(req.body.state),
    zipCode: trimText(req.body.zipCode),
    lat: parseOptionalNumber(req.body.lat),
    lng: parseOptionalNumber(req.body.lng)
  };

  if (!payload.line1 || !payload.city || !payload.state || !payload.zipCode) {
    throw new ApiError(StatusCodes.BAD_REQUEST, "line1, city, state and zipCode are required");
  }

  if (payload.lat !== undefined && (payload.lat < -90 || payload.lat > 90)) {
    throw new ApiError(StatusCodes.BAD_REQUEST, "Latitude must be between -90 and 90");
  }

  if (payload.lng !== undefined && (payload.lng < -180 || payload.lng > 180)) {
    throw new ApiError(StatusCodes.BAD_REQUEST, "Longitude must be between -180 and 180");
  }

  const user = await User.findById(req.user._id);
  user.addresses.push(payload);
  await user.save();
  res.status(StatusCodes.CREATED).json({ success: true, addresses: user.addresses });
});

export const deleteAddress = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  const beforeCount = user.addresses.length;
  user.addresses = user.addresses.filter((a) => a._id.toString() !== req.params.addressId);
  if (user.addresses.length === beforeCount) {
    throw new ApiError(StatusCodes.NOT_FOUND, "Address not found");
  }
  await user.save();
  res.json({ success: true, addresses: user.addresses });
});

export const listRestaurants = asyncHandler(async (req, res) => {
  const { cuisine, minRating, maxPrice, deliveryTime, search } = req.query;
  const query = Restaurant.visibleFilter();
  if (cuisine) query.cuisines = { $in: [new RegExp(literalSearch(cuisine), "i")] };
  if (minRating) query.rating = { $gte: Number(minRating) };
  if (deliveryTime) query.avgDeliveryTime = { $lte: Number(deliveryTime) };
  if (search) query.name = { $regex: literalSearch(search), $options: "i" };

  const restaurants = await Restaurant.find(query)
    .select(publicRestaurantFields)
    .sort({ rating: -1 });
  let foods = [];
  if (maxPrice) {
    foods = await FoodItem.find({ price: { $lte: Number(maxPrice) } });
  }

  const filtered = maxPrice
    ? restaurants.filter((r) => foods.some((f) => f.restaurant.toString() === r._id.toString()))
    : restaurants;

  const now = Date.now();
  const withOffers = filtered.map((restaurant) => {
    const restaurantObj = restaurant.toObject();
    const activeOffers = (restaurantObj.offers || []).filter((offer) => {
      if (offer?.isActive === false) return false;
      if (offer?.startsAt && new Date(offer.startsAt).getTime() > now) return false;
      if (offer?.endsAt && new Date(offer.endsAt).getTime() < now) return false;
      return true;
    });
    return { ...restaurantObj, activeOffers };
  });

  res.json({ success: true, data: withOffers });
});

export const restaurantDetails = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findOne({ _id: req.params.restaurantId, ...Restaurant.visibleFilter() }).select(
    publicRestaurantFields
  );
  if (!restaurant) throw new ApiError(StatusCodes.NOT_FOUND, "Restaurant not found");
  const menu = await FoodItem.find({ restaurant: restaurant._id }).sort({ createdAt: -1 });
  const reviews = await Review.find({ restaurant: restaurant._id })
    .populate("user", "name")
    .sort({ createdAt: -1 })
    .limit(20);

  const averageRating = reviews.length
    ? reviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) / reviews.length
    : Number(restaurant.rating || 4.2);

  res.json({
    success: true,
    restaurant: {
      ...restaurant.toObject(),
      rating: Number(averageRating.toFixed(1)),
      reviewCount: reviews.length,
      activeOffers: (restaurant.offers || []).filter((offer) => {
        if (offer?.isActive === false) return false;
        if (offer?.startsAt && new Date(offer.startsAt).getTime() > Date.now()) return false;
        if (offer?.endsAt && new Date(offer.endsAt).getTime() < Date.now()) return false;
        return true;
      })
    },
    menu,
    reviews
  });
});

export const listPublicFoodItems = asyncHandler(async (req, res) => {
  const limit = Math.max(1, Math.min(Number.parseInt(req.query.limit, 10) || 50, 200));
  const visible = await Restaurant.distinct("_id", Restaurant.visibleFilter());
  const items = await FoodItem.find({ restaurant: { $in: visible } })
    .populate("restaurant", "name")
    .sort({ rating: -1, createdAt: -1 })
    .limit(limit);
  res.json({ success: true, items });
});

export const addToCart = asyncHandler(async (req, res) => {
  const { foodItemId } = req.body;
  const quantity = req.body.quantity === undefined ? 1 : req.body.quantity;

  if (!foodItemId) throw new ApiError(StatusCodes.BAD_REQUEST, "foodItemId is required");
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
    throw new ApiError(StatusCodes.BAD_REQUEST, "Quantity must be an integer between 1 and 20");
  }

  const food = await FoodItem.findOne({ _id: foodItemId, isAvailable: true });
  if (!food || !await Restaurant.exists({ _id: food.restaurant, ...Restaurant.visibleFilter() }))
    throw new ApiError(404, "Food item unavailable");

  let cart = await Cart.findOne({ user: req.user._id });
  if (!cart) cart = await Cart.create({ user: req.user._id, items: [] });

  const index = cart.items.findIndex((i) => i.foodItem.equals(food._id));
  if (index > -1) cart.items[index].quantity += quantity;
  else cart.items.push({ foodItem: foodItemId, quantity });

  await cart.save();
  res.json({ success: true, cart });
});

export const getCart = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id }).populate("items.foodItem");
  res.json({ success: true, cart: cart || { items: [] } });
});

export const removeFromCart = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) throw new ApiError(StatusCodes.NOT_FOUND, "Cart not found");
  cart.items = cart.items.filter((item) => item.foodItem.toString() !== req.params.foodItemId);
  await cart.save();
  res.json({ success: true, cart });
});

export const updateCartItemQuantity = asyncHandler(async (req, res) => {
  const quantity = req.body.quantity;
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
    throw new ApiError(StatusCodes.BAD_REQUEST, "Quantity must be an integer between 1 and 20");
  }

  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) throw new ApiError(StatusCodes.NOT_FOUND, "Cart not found");

  const item = cart.items.find((i) => i.foodItem.toString() === req.params.foodItemId);
  if (!item) throw new ApiError(StatusCodes.NOT_FOUND, "Item not found in cart");

  item.quantity = quantity;
  await cart.save();
  res.json({ success: true, cart });
});

export const toggleFavourite = asyncHandler(async (req, res) => {
  const foodItemId = trimText(req.body.foodItemId);
  if (!foodItemId) throw new ApiError(StatusCodes.BAD_REQUEST, "foodItemId is required");

  const food = await FoodItem.findById(foodItemId);
  if (!food) throw new ApiError(StatusCodes.NOT_FOUND, "Food item not found");

  const user = await User.findById(req.user._id);
  const exists = user.favourites.some((id) => id.toString() === foodItemId);
  if (exists) user.favourites = user.favourites.filter((id) => id.toString() !== foodItemId);
  else user.favourites.push(foodItemId);
  await user.save();
  res.json({ success: true, favourites: user.favourites });
});

export const getFavourites = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate({
    path: "favourites",
    match: { restaurant: { $in: await Restaurant.distinct("_id", Restaurant.visibleFilter()) } },
    populate: { path: "restaurant", select: "name" }
  });
  res.json({ success: true, favourites: user?.favourites || [] });
});

export const placeOrder = asyncHandler(async (req, res) => {
  const { addressId, promoCode, itemCustomizations } = req.body;
  const user = await User.findById(req.user._id);
  const cart = await Cart.findOne({ user: req.user._id }).populate("items.foodItem");
  if (!cart || !cart.items.length) throw new ApiError(StatusCodes.BAD_REQUEST, "Cart is empty");
  validateCart(cart);

  if (itemCustomizations !== undefined && !Array.isArray(itemCustomizations)) {
    throw new ApiError(StatusCodes.BAD_REQUEST, "itemCustomizations must be an array");
  }

  const customizationMap = new Map();
  for (const itemCustomization of itemCustomizations || []) {
    const foodItemId = trimText(itemCustomization?.foodItemId);
    if (!foodItemId) {
      throw new ApiError(StatusCodes.BAD_REQUEST, "foodItemId is required in itemCustomizations");
    }
    customizationMap.set(foodItemId, itemCustomization);
  }

  const cartFoodItemIds = new Set(cart.items.map((item) => item.foodItem._id.toString()));
  for (const foodItemId of customizationMap.keys()) {
    if (!cartFoodItemIds.has(foodItemId)) {
      throw new ApiError(StatusCodes.BAD_REQUEST, "Customizations can only be provided for items in cart");
    }
  }

  const restaurantId = cart.items[0].foodItem.restaurant;
  const isSingleRestaurant = cart.items.every(
    (item) => item.foodItem.restaurant.toString() === restaurantId.toString()
  );
  if (!isSingleRestaurant) throw new ApiError(StatusCodes.BAD_REQUEST, "Cart must have one restaurant only");

  const address = user.addresses.find((a) => a._id.toString() === addressId);
  if (!address) throw new ApiError(StatusCodes.BAD_REQUEST, "Invalid address");
  const restaurant = await Restaurant.findOne({ _id: restaurantId, ...Restaurant.visibleFilter() });
  if (!restaurant) throw new ApiError(StatusCodes.NOT_FOUND, "Restaurant not found");

  const orderItems = cart.items.map((item) => {
    const customization = sanitizeOrderItemCustomization({
      rawCustomization: customizationMap.get(item.foodItem._id.toString()),
      itemName: item.foodItem.name,
      toppingOptions: resolveFoodItemToppingOptions(item.foodItem),
      allowSpecialInstructions: item.foodItem?.customization?.allowSpecialInstructions !== false
    });
    const baseLineTotal = Number(item.foodItem.price || 0) * Number(item.quantity || 0);
    const addOnTotal = Number(customization?.addOnTotal || 0);
    return {
      foodItem: item.foodItem._id,
      name: item.foodItem.name,
      price: item.foodItem.price,
      quantity: item.quantity,
      customization: customization
        ? {
            toppings: customization.toppings,
            specialInstructions: customization.specialInstructions
          }
        : undefined,
      lineTotal: baseLineTotal + addOnTotal
    };
  });

  const subtotal = orderItems.reduce((sum, item) => sum + item.lineTotal, 0);
  const pricing = computeOrderPricing({ subtotal, promoCode, restaurant });
  const itemCount = cart.items.reduce((sum, item) => sum + item.quantity, 0);
  const eta = estimateDelivery({ restaurant, address, itemCount });

  const order = await Order.create({
    user: user._id,
    restaurant: restaurantId,
    items: orderItems.map((item) => ({
      foodItem: item.foodItem,
      name: item.name,
      price: item.price,
      quantity: item.quantity,
      customization: item.customization
    })),
    subtotal: pricing.subtotal,
    deliveryFee: pricing.deliveryFee,
    taxes: pricing.taxes,
    discount: pricing.discount,
    promoCode: pricing.promo?.code || null,
    promoDescription: pricing.promo?.label || null,
    total: pricing.total,
    timeline: [{ status: "Placed", at: new Date() }],
    address: {
      line1: address.line1,
      city: address.city,
      state: address.state,
      zipCode: address.zipCode,
      lat: address.lat,
      lng: address.lng
    },
    estimatedDeliveryMins: eta.etaMinutes,
    estimatedDeliveryAt: eta.etaAt,
    estimatedDistanceKm: eta.distanceKm,
    etaConfidence: eta.confidence
  });

  // Keep a lightweight memory of user taste for future suggestions.
  const newTags = cart.items.flatMap((item) => item.foodItem.tasteTags || []);
  user.pastOrderTags = [...new Set([...(user.pastOrderTags || []), ...newTags])].slice(-15);
  await user.save();

  cart.items = [];
  await cart.save();

  emitRestaurantNewOrder(restaurantId.toString(), order);
  const notification = await Notification.create({
    restaurant: restaurantId,
    type: "new_order",
    title: "New Order Placed",
    message: `Order ${order._id} placed with total ${pricing.total}`,
    metadata: { orderId: order._id, total: pricing.total }
  });
  emitRestaurantNotification(restaurantId.toString(), notification);
  emitOrderUpdate(order);
  res.status(StatusCodes.CREATED).json({ success: true, order });
});

export const getCartEstimate = asyncHandler(async (req, res) => {
  const { addressId, promoCode, itemCustomizations: itemCustomizationsRaw } = req.query;
  const user = await User.findById(req.user._id);
  const cart = await Cart.findOne({ user: req.user._id }).populate("items.foodItem");
  if (!cart || !cart.items.length) throw new ApiError(StatusCodes.BAD_REQUEST, "Cart is empty");
  validateCart(cart);

  let itemCustomizations = [];
  if (itemCustomizationsRaw) {
    try {
      const parsed = JSON.parse(String(itemCustomizationsRaw));
      if (!Array.isArray(parsed)) {
        throw new Error("invalid");
      }
      itemCustomizations = parsed;
    } catch (_err) {
      throw new ApiError(StatusCodes.BAD_REQUEST, "itemCustomizations query param must be valid JSON array");
    }
  }

  const customizationMap = new Map();
  for (const itemCustomization of itemCustomizations) {
    const foodItemId = trimText(itemCustomization?.foodItemId);
    if (!foodItemId) {
      throw new ApiError(StatusCodes.BAD_REQUEST, "foodItemId is required in itemCustomizations");
    }
    customizationMap.set(foodItemId, itemCustomization);
  }

  const cartFoodItemIds = new Set(cart.items.map((item) => item.foodItem._id.toString()));
  for (const foodItemId of customizationMap.keys()) {
    if (!cartFoodItemIds.has(foodItemId)) {
      throw new ApiError(StatusCodes.BAD_REQUEST, "Customizations can only be provided for items in cart");
    }
  }

  if (!addressId) throw new ApiError(StatusCodes.BAD_REQUEST, "Address is required");
  const address = user.addresses.find((a) => a._id.toString() === String(addressId));
  if (!address) throw new ApiError(StatusCodes.BAD_REQUEST, "Invalid address");

  const restaurantId = cart.items[0].foodItem.restaurant;
  const isSingleRestaurant = cart.items.every(
    (item) => item.foodItem.restaurant.toString() === restaurantId.toString()
  );
  if (!isSingleRestaurant) throw new ApiError(StatusCodes.BAD_REQUEST, "Cart must have one restaurant only");

  const restaurant = await Restaurant.findOne({ _id: restaurantId, ...Restaurant.visibleFilter() });
  if (!restaurant) throw new ApiError(StatusCodes.NOT_FOUND, "Restaurant not found");

  const subtotal = cart.items.reduce((sum, item) => {
    const baseLineTotal = Number(item.foodItem.price || 0) * Number(item.quantity || 0);
    const customization = sanitizeOrderItemCustomization({
      rawCustomization: customizationMap.get(item.foodItem._id.toString()),
      itemName: item.foodItem.name,
      toppingOptions: resolveFoodItemToppingOptions(item.foodItem),
      allowSpecialInstructions: item.foodItem?.customization?.allowSpecialInstructions !== false
    });
    return sum + baseLineTotal + Number(customization?.addOnTotal || 0);
  }, 0);
  const pricing = computeOrderPricing({ subtotal, promoCode, restaurant });
  const itemCount = cart.items.reduce((sum, item) => sum + item.quantity, 0);
  const eta = estimateDelivery({ restaurant, address, itemCount });

  res.json({
    success: true,
    estimate: {
      subtotal: pricing.subtotal,
      deliveryFee: pricing.deliveryFee,
      taxes: pricing.taxes,
      discount: pricing.discount,
      total: pricing.total,
      promo: pricing.promo,
      etaMinutes: eta.etaMinutes,
      etaAt: eta.etaAt,
      distanceKm: eta.distanceKm,
      confidence: eta.confidence
    }
  });
});

export const listAvailablePromos = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id }).populate("items.foodItem", "restaurant");
  const restaurantId = cart?.items?.[0]?.foodItem?.restaurant;
  const restaurantOffers = restaurantId
    ? getActiveRestaurantOffers(await Restaurant.findOne({ _id: restaurantId, ...Restaurant.visibleFilter() }).select("offers"))
    : [];
  const promos = Object.values(PROMO_RULES).map((promo) => ({
    code: promo.code,
    label: promo.label,
    minSubtotal: promo.minSubtotal,
    expiresAt: promo.expiresAt
  }));
  promos.push(
    ...restaurantOffers.map((offer) => ({
      code: offer.code || null,
      label: offer.description || offer.title,
      minSubtotal: offer.minOrder || 0,
      restaurantOffer: true,
      autoApply: !offer.code
    }))
  );
  res.json({ success: true, promos });
});

export const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ user: req.user._id })
    .populate("restaurant", "name image")
    .sort({ createdAt: -1 });
  res.json({ success: true, orders });
});

export const getOrderDetails = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.orderId, user: req.user._id })
    .populate("restaurant", "name image").populate("deliveryPartner", "vehicleType");
  if (!order) throw new ApiError(StatusCodes.NOT_FOUND, "Order not found");
  res.json({ success: true, order });
});

export const submitFeedback = asyncHandler(async (req, res) => {
  const orderId = trimText(req.body.orderId);
  if (!orderId) throw new ApiError(StatusCodes.BAD_REQUEST, "orderId is required");

  const order = await Order.findOne({ _id: orderId, user: req.user._id });
  if (!order) throw new ApiError(StatusCodes.NOT_FOUND, "Order not found");

  const ratings = {
    foodQuality: toRatingValue(req.body?.ratings?.foodQuality),
    packaging: toRatingValue(req.body?.ratings?.packaging),
    deliveryExperience: toRatingValue(req.body?.ratings?.deliveryExperience),
    valueForMoney: toRatingValue(req.body?.ratings?.valueForMoney)
  };

  for (const [key, value] of Object.entries(ratings)) {
    if (!Number.isFinite(value) || value < 0 || value > 5) {
      throw new ApiError(StatusCodes.BAD_REQUEST, `${key} rating must be between 0 and 5`);
    }
  }

  const comment = trimText(req.body.comment);
  if (comment.length > 500) {
    throw new ApiError(StatusCodes.BAD_REQUEST, "Comment must be 500 characters or less");
  }

  const feedback = await Feedback.findOneAndUpdate(
    { user: req.user._id, order: order._id },
    {
      $set: {
        reviewed: false,
        user: req.user._id,
        order: order._id,
        restaurant: order.restaurant,
        ratings,
        comment: comment || undefined
      }
    },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  )
    .populate("restaurant", "name")
    .populate("order", "status createdAt")
    .populate("user", "name email");

  res.status(StatusCodes.CREATED).json({ success: true, feedback });
});

export const getMyFeedback = asyncHandler(async (req, res) => {
  const feedbacks = await Feedback.find({ user: req.user._id })
    .populate("restaurant", "name")
    .populate("order", "status createdAt")
    .sort({ createdAt: -1 });
  res.json({ success: true, feedbacks });
});

export const addReview = asyncHandler(async (req, res) => {
  const restaurantId = trimText(req.body.restaurantId);
  const foodItemId = trimText(req.body.foodItemId);
  const rating = Number(req.body.rating);
  const comment = trimText(req.body.comment);

  if (!restaurantId) throw new ApiError(StatusCodes.BAD_REQUEST, "restaurantId is required");
  if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
    throw new ApiError(StatusCodes.BAD_REQUEST, "Rating must be between 1 and 5");
  }

  if (foodItemId) {
    const food = await FoodItem.findOne({ _id: foodItemId, restaurant: restaurantId });
    if (!food) throw new ApiError(StatusCodes.NOT_FOUND, "Food item not found");
  }

  const review = await Review.create({
    user: req.user._id,
    restaurant: restaurantId,
    foodItem: foodItemId || undefined,
    rating,
    comment
  });

  const notification = await Notification.create({
    restaurant: restaurantId,
    type: "new_review",
    title: "New Review Received",
    message: `You received a ${rating}/5 review.`,
    metadata: { reviewId: review._id, rating }
  });
  emitRestaurantNotification(restaurantId, notification);
  res.status(StatusCodes.CREATED).json({ success: true, review });
});
