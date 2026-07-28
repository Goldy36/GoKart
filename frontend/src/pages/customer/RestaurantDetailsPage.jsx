import { useEffect, useState } from "react";
import { useLocation, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import client from "../../api/client";
import FoodCard from "../../components/cards/FoodCard";
import Loader from "../../components/common/Loader";
import { useCartStore } from "../../store/cartStore";
import SafeImage from "../../components/common/SafeImage";

const RestaurantDetailsPage = () => {
  const { id } = useParams();
  const location = useLocation();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [highlightedItemId, setHighlightedItemId] = useState("");
  const addToCart = useCartStore((state) => state.addToCart);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError("");
      try {
        const response = await client.get(`/public/restaurants/${id}`);
        setData(response.data);
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load restaurant details");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id]);

  useEffect(() => {
    if (!data?.menu?.length) return;

    const params = new URLSearchParams(location.search);
    const requestedItemId = params.get("item");
    if (!requestedItemId) return;

    const exists = data.menu.some((menuItem) => menuItem._id === requestedItemId);
    if (!exists) return;

    setHighlightedItemId(requestedItemId);

    const targetId = `food-item-${requestedItemId}`;
    const timer = setTimeout(() => {
      const target = document.getElementById(targetId);
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }, 120);

    return () => clearTimeout(timer);
  }, [data?.menu, location.search]);

  const onAdd = async (foodItemId) => {
    try {
      await addToCart(foodItemId);
      toast.success("Added to cart");
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not add to cart");
    }
  };

  const onFav = async (foodItemId) => {
    try {
      await client.post("/user/favourites", { foodItemId });
      toast.success("Updated wishlist");
    } catch {
      toast.error("Failed to update wishlist");
    }
  };

  if (loading) return <Loader text="Loading menu..." />;

  if (error) {
    return <p className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">{error}</p>;
  }

  if (!data) return null;

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-3xl border border-white/10">
        <SafeImage
          src={data.restaurant.image}
          alt={data.restaurant.name}
          className="h-60 w-full object-cover"
          loading="lazy"
        />
      </div>
      <h1 className="text-3xl font-bold">{data.restaurant.name}</h1>
      <p className="text-slate-300">{data.restaurant.description}</p>
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <span className="rounded-full bg-gokart-orange/20 px-3 py-1 text-gokart-orange">
          Rating: {data.restaurant.rating || "N/A"}
        </span>
        <span className="rounded-full bg-white/10 px-3 py-1 text-slate-200">
          {data.restaurant.reviewCount || data.reviews?.length || 0} reviews
        </span>
      </div>
      {data.restaurant?.activeOffers?.length ? (
        <div className="rounded-xl border border-gokart-green/30 bg-gokart-green/10 p-3">
          <h3 className="text-sm font-semibold text-gokart-green">Available Offers</h3>
          <div className="mt-1 space-y-1 text-sm text-slate-200">
            {data.restaurant.activeOffers.map((offer) => (
              <p key={offer._id || `${offer.title}-${offer.code || "nocode"}`}>
                {offer.title}
                {offer.code ? ` (${offer.code})` : ""}
                {offer.description ? ` - ${offer.description}` : ""}
              </p>
            ))}
          </div>
        </div>
      ) : null}
      {data.menu?.length ? (
        <div className="grid gap-4 md:grid-cols-3">
          {data.menu.map((item) => (
            <div key={item._id} id={`food-item-${item._id}`}>
              <FoodCard
                item={item}
                onAdd={onAdd}
                onFav={onFav}
                highlighted={highlightedItemId === item._id}
              />
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-white/20 p-6 text-center text-slate-300">
          This restaurant has no available menu items right now.
        </div>
      )}
      <section className="space-y-3">
        <h2 className="text-2xl font-semibold">Customer Reviews</h2>
        {data.reviews?.length ? (
          <div className="grid gap-3 md:grid-cols-2">
            {data.reviews.map((review) => (
              <article key={review._id} className="rounded-2xl border border-white/10 bg-slate-900/70 p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-white">{review.user?.name || "Verified User"}</p>
                  <span className="rounded-full bg-gokart-orange/20 px-2 py-1 text-xs text-gokart-orange">
                    {review.rating}/5
                  </span>
                </div>
                <p className="mt-2 text-sm text-slate-300">{review.comment || "Great experience."}</p>
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-white/20 p-4 text-slate-300">
            No reviews yet for this restaurant.
          </div>
        )}
      </section>
    </div>
  );
};

export default RestaurantDetailsPage;
