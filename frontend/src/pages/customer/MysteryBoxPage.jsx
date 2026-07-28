import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import client from "../../api/client";
import SafeImage from "../../components/common/SafeImage";
import { useAuth } from "../../context/AuthContext";
import { useCartStore } from "../../store/cartStore";

const DEFAULT_FILTERS = {
  budget: 600,
  mood: "happy",
  taste: "spicy",
  vegOnly: false,
  itemsPerBox: 3
};

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

const parseTags = (value) => {
  if (Array.isArray(value)) return value.map((tag) => String(tag).toLowerCase());
  return [];
};

const tagMatchScore = (item, mood, taste) => {
  const moodTags = parseTags(item.moodTags);
  const tasteTags = parseTags(item.tasteTags);
  const moodHit = mood ? moodTags.some((tag) => tag.includes(mood) || mood.includes(tag)) : false;
  const tasteHit = taste ? tasteTags.some((tag) => tag.includes(taste) || taste.includes(tag)) : false;
  return (moodHit ? 4 : 0) + (tasteHit ? 5 : 0);
};

const getComboReason = (combo, mood, taste, budget) => {
  const reasons = [];
  const moodHits = combo.filter((item) => parseTags(item.moodTags).some((tag) => tag.includes(mood))).length;
  const tasteHits = combo.filter((item) => parseTags(item.tasteTags).some((tag) => tag.includes(taste))).length;
  const total = combo.reduce((sum, item) => sum + Number(item.price || 0), 0);

  if (tasteHits > 0) reasons.push(`matches your ${taste} preference`);
  if (moodHits > 0) reasons.push(`fits a ${mood} mood`);
  if (total <= budget) reasons.push(`stays inside Rs ${budget}`);
  if (combo.length >= 3) reasons.push("balanced 3-item spread");

  return reasons.length > 0 ? reasons.join(" | ") : "smartly balanced by price and rating";
};

const getRestaurantId = (item) =>
  typeof item.restaurant === "string" ? item.restaurant : item.restaurant?._id || "unknown-restaurant";

const getRestaurantName = (item) =>
  typeof item.restaurant === "string" ? "Partner Kitchen" : item.restaurant?.name || "Partner Kitchen";

const buildMysteryBoxes = (items, filters, spinSeed) => {
  const budget = Number(filters.budget) || DEFAULT_FILTERS.budget;
  const mood = String(filters.mood || "").trim().toLowerCase();
  const taste = String(filters.taste || "").trim().toLowerCase();
  const vegOnly = Boolean(filters.vegOnly);
  const itemsPerBox = clamp(Number(filters.itemsPerBox) || 3, 2, 3);

  const pool = items.filter(
    (item) =>
      Number(item.price) > 0 &&
      Number(item.price) <= budget &&
      (!vegOnly || Boolean(item.isVeg))
  );

  const grouped = pool.reduce((acc, item) => {
    const key = getRestaurantId(item);
    if (!acc.has(key)) acc.set(key, []);
    acc.get(key).push(item);
    return acc;
  }, new Map());

  const boxes = [];

  for (const [, menu] of grouped.entries()) {
    if (menu.length < 2) continue;

    const rankedMenu = [...menu].sort((a, b) => {
      const scoreA = tagMatchScore(a, mood, taste) + Number(a.rating || 4);
      const scoreB = tagMatchScore(b, mood, taste) + Number(b.rating || 4);
      return scoreB - scoreA;
    });

    const shortlist = rankedMenu.slice(0, 8 + (spinSeed % 3));
    let best = null;

    for (let i = 0; i < shortlist.length; i += 1) {
      for (let j = i + 1; j < shortlist.length; j += 1) {
        const pair = [shortlist[i], shortlist[j]];
        const pairPrice = pair.reduce((sum, item) => sum + Number(item.price || 0), 0);
        if (pairPrice > budget) continue;

        const candidates = [pair];
        if (itemsPerBox === 3) {
          for (let k = j + 1; k < shortlist.length; k += 1) {
            const trio = [shortlist[i], shortlist[j], shortlist[k]];
            const trioPrice = trio.reduce((sum, item) => sum + Number(item.price || 0), 0);
            if (trioPrice <= budget) candidates.push(trio);
          }
        }

        for (const combo of candidates) {
          const total = combo.reduce((sum, item) => sum + Number(item.price || 0), 0);
          const avgRating = combo.reduce((sum, item) => sum + Number(item.rating || 4), 0) / combo.length;
          const match = combo.reduce((sum, item) => sum + tagMatchScore(item, mood, taste), 0);
          const budgetUtilization = total / budget;
          const diversity = new Set(combo.map((item) => String(item.cuisine || item.name).toLowerCase())).size;

          const score =
            avgRating * 8 +
            match * 2 +
            clamp(budgetUtilization, 0.55, 1) * 9 +
            diversity * 1.25 +
            ((i + j + spinSeed) % 7) * 0.03;

          if (!best || score > best.score) {
            best = {
              score,
              confidence: clamp(Math.round(score * 3), 72, 99),
              total,
              items: combo,
              restaurantName: getRestaurantName(combo[0]),
              reason: getComboReason(combo, mood, taste, budget)
            };
          }
        }
      }
    }

    if (best) boxes.push(best);
  }

  return boxes.sort((a, b) => b.score - a.score).slice(0, 3);
};

const MysteryBoxCard = ({ box, onAdd }) => (
  <motion.article
    initial={{ opacity: 0, y: 18 }}
    animate={{ opacity: 1, y: 0 }}
    className="overflow-hidden rounded-3xl border border-white/10 bg-slate-900/85 shadow-xl"
  >
    <div className="relative h-44 w-full">
      <SafeImage src={box.items[0]?.image} alt={box.items[0]?.name || "Mystery Box"} className="h-full w-full object-cover" />
      <div className="absolute left-3 top-3 rounded-full bg-black/70 px-3 py-1 text-xs font-semibold text-gokart-orange">
        {box.confidence}% match
      </div>
      <div className="absolute bottom-3 right-3 rounded-full bg-black/70 px-3 py-1 text-xs text-slate-100">
        Rs {box.total}
      </div>
    </div>
    <div className="space-y-3 p-4">
      <div>
        <p className="text-xs uppercase tracking-[0.15em] text-slate-300">Mystery Box</p>
        <h2 className="mt-1 text-xl font-semibold text-white">{box.restaurantName}</h2>
        <p className="mt-1 text-sm text-slate-300">{box.reason}</p>
      </div>
      <div className="space-y-2">
        {box.items.map((item) => (
          <div key={item._id} className="flex items-center justify-between rounded-xl border border-white/10 bg-black/25 px-3 py-2">
            <div>
              <p className="text-sm font-semibold text-white">{item.name}</p>
              <p className="text-xs text-slate-300">
                {item.cuisine || "Signature pick"} | {item.rating?.toFixed?.(1) || item.rating || "4.3"}
              </p>
            </div>
            <p className="text-sm font-semibold text-gokart-green">Rs {item.price}</p>
          </div>
        ))}
      </div>
      <button
        onClick={() => onAdd(box)}
        className="w-full rounded-xl bg-gokart-orange px-4 py-2 font-semibold text-white shadow-glow"
      >
        Add Full Box To Cart
      </button>
    </div>
  </motion.article>
);

const MysteryBoxPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addToCart } = useCartStore();

  const [catalogItems, setCatalogItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [spinning, setSpinning] = useState(false);
  const [spinSeed, setSpinSeed] = useState(1);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);

  useEffect(() => {
    const loadCatalog = async () => {
      setLoading(true);
      try {
        const { data } = await client.get("/public/foods?limit=200");
        setCatalogItems(Array.isArray(data?.items) ? data.items : []);
      } catch {
        setCatalogItems([]);
      } finally {
        setLoading(false);
      }
    };
    loadCatalog();
  }, []);

  const boxes = useMemo(() => buildMysteryBoxes(catalogItems, filters, spinSeed), [catalogItems, filters, spinSeed]);

  const spinAgain = () => {
    setSpinning(true);
    setTimeout(() => {
      setSpinSeed((prev) => prev + 1);
      setSpinning(false);
    }, 350);
  };

  const addBoxToCart = async (box) => {
    if (!user) {
      toast.error("Please login as user to use Mystery Box");
      navigate("/login");
      return;
    }

    if (user.role !== "user") {
      toast.error("Switch to a user account to place orders");
      return;
    }

    try {
      for (const item of box.items) {
        await addToCart(item._id, 1);
      }
      toast.success("Mystery Box added to cart");
      navigate("/cart");
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not add mystery box to cart");
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-white/10 bg-gradient-to-r from-slate-900 to-black p-6">
        <p className="text-xs uppercase tracking-[0.2em] text-gokart-orange">Unique Feature</p>
        <h1 className="mt-2 text-3xl font-bold text-white md:text-4xl">Mystery Box Mode</h1>
        <p className="mt-3 max-w-3xl text-slate-300">
          Tell us your mood and budget. GoKart builds curated, single-restaurant bundles you can add in one tap.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button
            onClick={spinAgain}
            disabled={loading || spinning}
            className="rounded-xl bg-gokart-orange px-5 py-2 font-semibold text-white disabled:opacity-60"
          >
            {spinning ? "Spinning..." : "Spin New Boxes"}
          </button>
          <Link to="/ai" className="rounded-xl border border-white/25 px-5 py-2 text-white">
            Compare with AI Suggest
          </Link>
        </div>
      </section>

      <section className="grid gap-3 rounded-2xl border border-white/10 bg-slate-900/80 p-4 md:grid-cols-5">
        <label className="text-sm text-slate-200">
          Budget (Rs)
          <input
            type="number"
            min="150"
            className="mt-1 w-full rounded-lg border border-white/20 bg-black/25 px-3 py-2 text-white"
            value={filters.budget}
            onChange={(e) => setFilters((prev) => ({ ...prev, budget: Number(e.target.value) || 0 }))}
          />
        </label>
        <label className="text-sm text-slate-200">
          Mood
          <select
            className="mt-1 w-full rounded-lg border border-white/20 bg-black/25 px-3 py-2 text-white"
            value={filters.mood}
            onChange={(e) => setFilters((prev) => ({ ...prev, mood: e.target.value }))}
          >
            <option value="happy">happy</option>
            <option value="bored">bored</option>
            <option value="stressed">stressed</option>
            <option value="tired">tired</option>
            <option value="party">party</option>
          </select>
        </label>
        <label className="text-sm text-slate-200">
          Taste
          <select
            className="mt-1 w-full rounded-lg border border-white/20 bg-black/25 px-3 py-2 text-white"
            value={filters.taste}
            onChange={(e) => setFilters((prev) => ({ ...prev, taste: e.target.value }))}
          >
            <option value="spicy">spicy</option>
            <option value="savory">savory</option>
            <option value="crispy">crispy</option>
            <option value="cheesy">cheesy</option>
            <option value="sweet">sweet</option>
            <option value="healthy">healthy</option>
          </select>
        </label>
        <label className="text-sm text-slate-200">
          Items Per Box
          <select
            className="mt-1 w-full rounded-lg border border-white/20 bg-black/25 px-3 py-2 text-white"
            value={filters.itemsPerBox}
            onChange={(e) => setFilters((prev) => ({ ...prev, itemsPerBox: Number(e.target.value) }))}
          >
            <option value={2}>2 items</option>
            <option value={3}>3 items</option>
          </select>
        </label>
        <label className="flex items-end pb-2 text-sm text-slate-200">
          <input
            type="checkbox"
            className="mr-2 h-4 w-4 rounded border-white/30 bg-black/25"
            checked={filters.vegOnly}
            onChange={(e) => setFilters((prev) => ({ ...prev, vegOnly: e.target.checked }))}
          />
          Veg only
        </label>
      </section>

      {loading ? (
        <p className="text-slate-300">Loading menu to craft your boxes...</p>
      ) : boxes.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-5">
          <p className="text-slate-200">No mystery boxes fit this budget yet. Try increasing budget or turning off veg-only mode.</p>
        </div>
      ) : (
        <section className="grid gap-4 lg:grid-cols-3">
          {boxes.map((box, index) => (
            <MysteryBoxCard key={`${box.restaurantName}-${index}`} box={box} onAdd={addBoxToCart} />
          ))}
        </section>
      )}
    </div>
  );
};

export default MysteryBoxPage;
