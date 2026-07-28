const moodProfiles = {
  happy: ["crispy", "cheesy", "spicy", "party", "comfort", "dessert"],
  sad: ["comfort", "sweet", "warm", "rich", "classic"],
  tired: ["healthy", "light", "protein", "fresh", "balanced"],
  stressed: ["comfort", "warm", "spicy", "soup", "savory"],
  bored: ["fusion", "street", "crispy", "new", "spicy"],
  romantic: ["dessert", "italian", "sweet", "rich"],
  energetic: ["protein", "spicy", "grilled", "balanced"]
};

const tasteProfiles = {
  spicy: ["spicy", "peri", "schezwan", "chilli", "masala"],
  sweet: ["sweet", "dessert", "chocolate", "caramel", "gulab"],
  healthy: ["healthy", "salad", "grilled", "light", "fresh"],
  comfort: ["comfort", "rich", "creamy", "warm", "classic"],
  fast_food: ["burger", "pizza", "fries", "roll", "wrap", "sandwich"],
  indian: ["indian", "tikka", "biryani", "paneer", "masala", "korma"],
  chinese: ["chinese", "noodles", "fried rice", "schezwan", "momos"],
  italian: ["italian", "pizza", "pasta", "lasagna"]
};

const weatherProfiles = {
  hot: ["light", "fresh", "cool", "salad"],
  cold: ["warm", "soup", "comfort", "spicy"],
  rainy: ["crispy", "fried", "spicy", "tea-time"]
};

const timeProfiles = {
  breakfast: ["breakfast", "light", "sweet"],
  lunch: ["lunch", "balanced", "indian", "spicy"],
  evening: ["snack", "crispy", "fried"],
  dinner: ["comfort", "rich", "protein"],
  night: ["light", "comfort", "dessert"]
};

const normalize = (value) => String(value || "").trim().toLowerCase();

const tokenize = (value) =>
  normalize(value)
    .split(/[^a-z0-9]+/)
    .filter(Boolean);

const pickProfile = (map, key) => map[normalize(key)] || [];

const scoreKeywordMatches = (tokens, keywords, weight) => {
  if (!keywords.length || !tokens.length) return 0;
  const hitCount = keywords.filter((keyword) => tokens.some((token) => token.includes(keyword))).length;
  return hitCount * weight;
};

const summarizeReason = ({ mood, taste, withinBudget, rating, cuisine }) => {
  const parts = [];
  if (mood) parts.push(`fits a ${mood} mood`);
  if (taste) parts.push(`matches ${taste} cravings`);
  if (withinBudget) parts.push("within budget");
  if (rating >= 4.5) parts.push("highly rated");
  if (cuisine) parts.push(`${cuisine} pick`);
  return parts.slice(0, 3).join(" | ") || "balanced recommendation";
};

export const getSuggestions = ({
  mood,
  taste,
  budget,
  weather,
  timeOfDay,
  pastOrderTags,
  items,
  limit = 6
}) => {
  const normalizedMood = normalize(mood);
  const normalizedTaste = normalize(taste).replace(/\s+/g, "_");
  const normalizedWeather = normalize(weather);
  const normalizedTime = normalize(timeOfDay);
  const profileMood = pickProfile(moodProfiles, normalizedMood);
  const profileTaste = pickProfile(tasteProfiles, normalizedTaste);
  const profileWeather = pickProfile(weatherProfiles, normalizedWeather);
  const profileTime = pickProfile(timeProfiles, normalizedTime);
  const pastTags = (pastOrderTags || []).flatMap(tokenize);

  const scored = (items || []).map((item) => {
    const tokens = [
      ...tokenize(item.name),
      ...tokenize(item.cuisine),
      ...tokenize(item.description),
      ...(item.tasteTags || []).flatMap(tokenize),
      ...(item.moodTags || []).flatMap(tokenize)
    ];

    let score = 0;
    score += scoreKeywordMatches(tokens, profileTaste, 3);
    score += scoreKeywordMatches(tokens, profileMood, 2);
    score += scoreKeywordMatches(tokens, profileWeather, 1.5);
    score += scoreKeywordMatches(tokens, profileTime, 1.25);
    score += scoreKeywordMatches(tokens, pastTags, 0.8);

    const rating = Number(item.rating || 4);
    score += Math.max(0, rating - 3.5) * 2;

    const price = Number(item.price || 0);
    const hasBudget = Number.isFinite(Number(budget));
    const safeBudget = Number(budget);
    const withinBudget = !hasBudget || price <= safeBudget;

    if (hasBudget) {
      if (withinBudget) {
        score += 4;
      } else {
        const overflow = Math.max(0, price - safeBudget);
        score -= Math.min(6, overflow / 40);
      }

      const utilization = safeBudget > 0 ? price / safeBudget : 0;
      if (utilization > 0.45 && utilization <= 1.05) score += 1;
    }

    const reason = summarizeReason({
      mood: normalizedMood,
      taste: normalizedTaste.replace(/_/g, " "),
      withinBudget,
      rating,
      cuisine: item.cuisine
    });

    return {
      ...item,
      aiScore: Number(score.toFixed(2)),
      aiReason: reason
    };
  });

  const sorted = scored.sort((a, b) => b.aiScore - a.aiScore);
  const suggestions = sorted.slice(0, Math.max(1, limit));

  const combos = [];
  for (let i = 0; i < suggestions.length - 1 && combos.length < 2; i += 1) {
    for (let j = i + 1; j < suggestions.length && combos.length < 2; j += 1) {
      const first = suggestions[i];
      const second = suggestions[j];
      const totalPrice = Number(first.price || 0) + Number(second.price || 0);
      if (Number.isFinite(Number(budget)) && totalPrice > Number(budget) * 1.4) continue;
      combos.push({
        title: `Smart Combo #${combos.length + 1}`,
        items: [first, second],
        totalPrice,
        reason: `${first.aiReason} + ${second.aiReason}`
      });
    }
  }

  const surprise = suggestions[Math.floor(Math.random() * suggestions.length)] || null;

  const assistantMessage = suggestions.length
    ? `Based on your ${normalizedMood || "current"} mood, ${normalizedTaste.replace(/_/g, " ") || "taste"} preference${
        Number.isFinite(Number(budget)) ? ` and budget of Rs ${Number(budget)}` : ""
      }, these are your best picks right now.`
    : "I could not find a strong match yet. Try adjusting mood, taste or budget.";

  return {
    suggestions,
    combos,
    surprise,
    assistantMessage
  };
};
