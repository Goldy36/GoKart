import Restaurant from "../models/Restaurant.js";
import FoodItem from "../models/FoodItem.js";
import User from "../models/User.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getSuggestions } from "../services/aiSuggestionService.js";

export const getAiSuggestions = asyncHandler(async (req, res) => {
  const { mood, taste, budget, weather, timeOfDay, limit } = req.body;
  const foods = await FoodItem.find({ isAvailable: true, restaurant: { $in: await Restaurant.distinct("_id", Restaurant.visibleFilter()) } }).populate("restaurant", "name");
  const user = await User.findById(req.user._id).select("pastOrderTags");
  const parsedLimit = Number(limit);

  const result = getSuggestions({
    mood,
    taste,
    budget: budget ? Number(budget) : undefined,
    weather,
    timeOfDay,
    pastOrderTags: user?.pastOrderTags || [],
    items: foods,
    limit: Number.isInteger(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, 12) : 6
  });

  res.json({ success: true, ...result });
});
