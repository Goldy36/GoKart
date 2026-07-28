import { useEffect, useState } from "react";
import client from "../../api/client";
import RestaurantCard from "../../components/cards/RestaurantCard";
import Loader from "../../components/common/Loader";

const initialFilters = {
  search: "",
  cuisine: "",
  minRating: "",
  maxPrice: "",
  deliveryTime: ""
};

const RestaurantsPage = () => {
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState(initialFilters);
  const [error, setError] = useState("");

  const fetchRestaurants = async (overrideFilters) => {
    const queryFilters = overrideFilters || filters;
    setLoading(true);
    setError("");
    try {
      const { data } = await client.get("/public/restaurants", { params: queryFilters });
      setRestaurants(Array.isArray(data.data) ? data.data : []);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load restaurants");
      setRestaurants([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRestaurants();
  }, []);

  const resetFilters = () => {
    setFilters(initialFilters);
    fetchRestaurants(initialFilters);
  };

  const onKeyDown = (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      fetchRestaurants();
    }
  };

  if (loading) return <Loader text="Finding top restaurants..." />;

  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-bold">Restaurants</h1>

      <div className="grid gap-2 md:grid-cols-5">
        <input
          className="rounded-lg border border-white/15 bg-slate-900 px-3 py-2 text-sm"
          placeholder="Search name"
          value={filters.search}
          onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
          onKeyDown={onKeyDown}
        />
        <input
          className="rounded-lg border border-white/15 bg-slate-900 px-3 py-2 text-sm"
          placeholder="Cuisine"
          value={filters.cuisine}
          onChange={(e) => setFilters((prev) => ({ ...prev, cuisine: e.target.value }))}
          onKeyDown={onKeyDown}
        />
        <select
          className="rounded-lg border border-white/15 bg-slate-900 px-3 py-2 text-sm"
          value={filters.minRating}
          onChange={(e) => setFilters((prev) => ({ ...prev, minRating: e.target.value }))}
        >
          <option value="">Min rating</option>
          <option value="4">4+</option>
          <option value="4.5">4.5+</option>
        </select>
        <input
          type="number"
          min="0"
          className="rounded-lg border border-white/15 bg-slate-900 px-3 py-2 text-sm"
          placeholder="Max price"
          value={filters.maxPrice}
          onChange={(e) => setFilters((prev) => ({ ...prev, maxPrice: e.target.value }))}
          onKeyDown={onKeyDown}
        />
        <input
          type="number"
          min="0"
          className="rounded-lg border border-white/15 bg-slate-900 px-3 py-2 text-sm"
          placeholder="Delivery time <= min"
          value={filters.deliveryTime}
          onChange={(e) => setFilters((prev) => ({ ...prev, deliveryTime: e.target.value }))}
          onKeyDown={onKeyDown}
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <button onClick={fetchRestaurants} className="rounded-lg bg-gokart-orange px-4 py-2 text-white">
          Apply Filters
        </button>
        <button onClick={resetFilters} className="rounded-lg border border-white/20 px-4 py-2">
          Reset
        </button>
      </div>

      {error && (
        <p className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">{error}</p>
      )}

      {!error && <p className="text-sm text-slate-400">{restaurants.length} restaurants found</p>}

      {restaurants.length ? (
        <div className="grid gap-4 md:grid-cols-3">
          {restaurants.map((restaurant) => (
            <RestaurantCard key={restaurant._id} restaurant={restaurant} />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-white/20 p-8 text-center text-slate-300">
          No restaurants matched your filters.
        </div>
      )}
    </div>
  );
};

export default RestaurantsPage;
