import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import client from "../../api/client";
import RecommendationCard from "../../components/ai/RecommendationCard";
import { useAuth } from "../../context/AuthContext";
import { useCartStore } from "../../store/cartStore";
import { formatCurrency } from "../../utils/format";

const moodOptions = ["happy", "sad", "tired", "stressed", "bored", "romantic", "energetic"];
const tasteOptions = ["spicy", "sweet", "healthy", "comfort", "fast_food", "indian", "chinese", "italian"];
const weatherOptions = ["hot", "cold", "rainy"];
const timeOptions = ["breakfast", "lunch", "evening", "dinner", "night"];

const OFFLINE_ITEMS = [
  {
    _id: "offline-1",
    name: "Paneer Tikka Bowl",
    price: 240,
    image:
      "https://images.unsplash.com/photo-1512058564366-18510be2db19?q=80&w=1200&auto=format&fit=crop",
    restaurant: { name: "Spice Route" },
    moodTags: ["happy", "bored", "energetic"],
    tasteTags: ["spicy", "comfort", "indian"],
    weatherTags: ["hot", "rainy"],
    timeTags: ["lunch", "dinner"]
  },
  {
    _id: "offline-2",
    name: "Chicken Biryani",
    price: 290,
    image:
      "https://images.unsplash.com/photo-1633945274309-2c16a88b7f8d?q=80&w=1200&auto=format&fit=crop",
    restaurant: { name: "Royal Dum House" },
    moodTags: ["happy", "stressed"],
    tasteTags: ["spicy", "indian", "comfort"],
    weatherTags: ["cold", "rainy", "hot"],
    timeTags: ["lunch", "dinner"]
  },
  {
    _id: "offline-3",
    name: "Veg Hakka Noodles",
    price: 180,
    image:
      "https://images.unsplash.com/photo-1617093727343-374698b1b08d?q=80&w=1200&auto=format&fit=crop",
    restaurant: { name: "Wok Express" },
    moodTags: ["bored", "happy"],
    tasteTags: ["spicy", "chinese", "fast_food"],
    weatherTags: ["hot", "cold"],
    timeTags: ["lunch", "dinner"]
  },
  {
    _id: "offline-4",
    name: "Masala Dosa",
    price: 140,
    image:
      "https://images.unsplash.com/photo-1668236543090-82eba5ee5976?q=80&w=1200&auto=format&fit=crop",
    restaurant: { name: "South Corner" },
    moodTags: ["calm", "happy"],
    tasteTags: ["indian", "comfort", "healthy"],
    weatherTags: ["hot", "rainy"],
    timeTags: ["breakfast", "dinner"]
  }
];

const buildOfflineSuggestions = (filters) => {
  const mood = String(filters.mood || "").toLowerCase();
  const taste = String(filters.taste || "").toLowerCase();
  const weather = String(filters.weather || "").toLowerCase();
  const timeOfDay = String(filters.timeOfDay || "").toLowerCase();
  const budget = Number(filters.budget) || 300;

  const suggestions = OFFLINE_ITEMS.map((item) => {
    let score = 0;
    if (item.moodTags.some((tag) => mood.includes(tag) || tag.includes(mood))) score += 3;
    if (item.tasteTags.some((tag) => taste.includes(tag) || tag.includes(taste))) score += 4;
    if (item.weatherTags.some((tag) => weather.includes(tag) || tag.includes(weather))) score += 2;
    if (item.timeTags.some((tag) => timeOfDay.includes(tag) || tag.includes(timeOfDay))) score += 2;
    if (item.price <= budget) score += 3;

    return {
      ...item,
      aiScore: score,
      aiReason: `mood: ${filters.mood}, taste: ${filters.taste}, budget fit: ${item.price <= budget ? "yes" : "no"}`
    };
  })
    .sort((a, b) => b.aiScore - a.aiScore)
    .slice(0, 6);

  const combos =
    suggestions.length >= 2
      ? [
          {
            title: "Offline Smart Combo",
            items: [suggestions[0], suggestions[1]],
            totalPrice: suggestions[0].price + suggestions[1].price,
            reason: "Top two picks based on your filters"
          }
        ]
      : [];

  return {
    success: true,
    suggestions,
    combos,
    surprise: suggestions[0] || null,
    offline: true,
    assistantMessage: `Live AI is unavailable right now, so I picked the closest matches for your ${filters.mood} mood within around ${formatCurrency(
      budget
    )}.`
  };
};

const AiSuggestionPage = () => {
  const { user } = useAuth();
  const { addToCart } = useCartStore();
  const [filters, setFilters] = useState({
    mood: "happy",
    taste: "spicy",
    budget: 300,
    weather: "hot",
    timeOfDay: "dinner"
  });
  const [result, setResult] = useState({
    suggestions: [],
    combos: [],
    surprise: null,
    assistantMessage: "Tell me your mood and budget, and I will suggest what to eat.",
    offline: false
  });
  const [loading, setLoading] = useState(false);
  const [busyItemId, setBusyItemId] = useState("");
  const [favouriteIds, setFavouriteIds] = useState(new Set());

  useEffect(() => {
    const loadFavourites = async () => {
      if (!user || user.role !== "user") return;
      try {
        const { data } = await client.get("/user/favourites");
        setFavouriteIds(new Set((data.favourites || []).map((item) => item._id)));
      } catch {
        setFavouriteIds(new Set());
      }
    };

    loadFavourites();
  }, [user]);

  const askAI = async () => {
    setLoading(true);
    try {
      const payload = { ...filters, limit: 8 };
      const { data } = await client.post("/ai/suggestions", payload);
      if (Array.isArray(data?.suggestions) && data.suggestions.length > 0) {
        setResult({
          suggestions: data.suggestions,
          combos: data.combos || [],
          surprise: data.surprise || null,
          assistantMessage:
            data.assistantMessage || "Here are your best matches based on mood, taste, weather and budget.",
          offline: false
        });
      } else {
        const offline = buildOfflineSuggestions(filters);
        setResult(offline);
        toast("No live suggestions returned, showing backup picks.");
      }
    } catch (err) {
      const offline = buildOfflineSuggestions(filters);
      setResult(offline);
      toast.error(err.response?.data?.message || "AI backend unavailable. Showing backup picks.");
    } finally {
      setLoading(false);
    }
  };

  const applyQuickMode = (mode) => {
    if (mode === "comfort") {
      setFilters((prev) => ({ ...prev, mood: "sad", taste: "comfort", weather: "cold", budget: 350 }));
      return;
    }

    if (mode === "light") {
      setFilters((prev) => ({ ...prev, mood: "tired", taste: "healthy", weather: "hot", budget: 280 }));
      return;
    }

    if (mode === "party") {
      setFilters((prev) => ({ ...prev, mood: "happy", taste: "fast_food", weather: "rainy", budget: 500 }));
    }
  };

  const handleAddToCart = async (item) => {
    if (!item?._id || String(item._id).startsWith("offline-")) {
      toast("This is a backup suggestion. Open restaurants to order similar items.");
      return;
    }

    setBusyItemId(item._id);
    try {
      await addToCart(item._id, 1);
      toast.success(`${item.name} added to cart`);
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not add item to cart");
    } finally {
      setBusyItemId("");
    }
  };

  const handleToggleFavourite = async (item) => {
    if (!item?._id || String(item._id).startsWith("offline-")) {
      toast("Backup suggestions cannot be saved to favourites.");
      return;
    }

    setBusyItemId(item._id);
    try {
      await client.post("/user/favourites", { foodItemId: item._id });
      setFavouriteIds((prev) => {
        const next = new Set(prev);
        if (next.has(item._id)) {
          next.delete(item._id);
          toast.success("Removed from favourites");
        } else {
          next.add(item._id);
          toast.success("Saved to favourites");
        }
        return next;
      });
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not update favourites");
    } finally {
      setBusyItemId("");
    }
  };

  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-bold">AI Food Assistant</h1>

      <div className="rounded-2xl border border-gokart-orange/30 bg-gokart-orange/10 p-4 text-sm text-slate-200">
        <p className="font-semibold text-gokart-orange">Assistant</p>
        <p className="mt-1">{result.assistantMessage}</p>
        {result.offline && <p className="mt-2 text-xs text-slate-300">Running in backup suggestion mode.</p>}
      </div>

      <div className="grid gap-2 rounded-2xl border border-white/10 bg-slate-900 p-4 md:grid-cols-5">
        <label className="text-sm">
          Mood
          <select
            className="mt-1 w-full rounded-lg border border-white/15 bg-black/20 px-3 py-2"
            value={filters.mood}
            onChange={(e) => setFilters((prev) => ({ ...prev, mood: e.target.value }))}
          >
            {moodOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>

        <label className="text-sm">
          Taste
          <select
            className="mt-1 w-full rounded-lg border border-white/15 bg-black/20 px-3 py-2"
            value={filters.taste}
            onChange={(e) => setFilters((prev) => ({ ...prev, taste: e.target.value }))}
          >
            {tasteOptions.map((option) => (
              <option key={option} value={option}>
                {option.replace("_", " ")}
              </option>
            ))}
          </select>
        </label>

        <label className="text-sm">
          Weather
          <select
            className="mt-1 w-full rounded-lg border border-white/15 bg-black/20 px-3 py-2"
            value={filters.weather}
            onChange={(e) => setFilters((prev) => ({ ...prev, weather: e.target.value }))}
          >
            {weatherOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>

        <label className="text-sm">
          Time
          <select
            className="mt-1 w-full rounded-lg border border-white/15 bg-black/20 px-3 py-2"
            value={filters.timeOfDay}
            onChange={(e) => setFilters((prev) => ({ ...prev, timeOfDay: e.target.value }))}
          >
            {timeOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>

        <label className="text-sm">
          Budget ({formatCurrency(filters.budget)})
          <input
            type="range"
            min="100"
            max="1000"
            step="10"
            className="mt-3 w-full"
            value={filters.budget}
            onChange={(e) => setFilters((prev) => ({ ...prev, budget: Number(e.target.value) }))}
          />
        </label>
      </div>

      <div className="flex flex-wrap gap-2">
        <button onClick={askAI} className="rounded-lg bg-gokart-orange px-4 py-2 text-white">
          {loading ? "Thinking..." : "Find My Meal"}
        </button>
        <button onClick={() => applyQuickMode("comfort")} className="rounded-lg border border-white/20 px-4 py-2">
          Comfort Mode
        </button>
        <button onClick={() => applyQuickMode("light")} className="rounded-lg border border-white/20 px-4 py-2">
          Light Mode
        </button>
        <button onClick={() => applyQuickMode("party")} className="rounded-lg border border-white/20 px-4 py-2">
          Party Mode
        </button>
      </div>

      {result.combos?.length > 0 &&
        Array.isArray(result.combos[0]?.items) &&
        result.combos[0].items.length > 0 && (
          <div className="rounded-xl border border-gokart-green/30 bg-gokart-green/10 p-4">
            <p className="font-semibold text-gokart-green">{result.combos[0].title}</p>
            <p className="text-sm text-slate-300">
              {result.combos[0].items[0]?.name || "Item 1"}
              {result.combos[0].items[1]?.name ? ` + ${result.combos[0].items[1].name}` : ""}
              {" = "}
              {formatCurrency(result.combos[0].totalPrice || 0)}
            </p>
            {result.combos[0].reason && <p className="mt-1 text-xs text-slate-300">{result.combos[0].reason}</p>}
          </div>
        )}

      <div className="grid gap-4 md:grid-cols-3">
        {result.suggestions?.filter(Boolean).map((item) => (
          <RecommendationCard
            key={item._id}
            item={item}
            onAddToCart={handleAddToCart}
            onToggleFavourite={handleToggleFavourite}
            isFavourite={favouriteIds.has(item._id)}
            busy={busyItemId === item._id}
          />
        ))}
      </div>
    </div>
  );
};

export default AiSuggestionPage;
