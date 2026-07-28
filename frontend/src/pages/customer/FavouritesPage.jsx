import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import client from "../../api/client";
import Loader from "../../components/common/Loader";
import SafeImage from "../../components/common/SafeImage";
import { useCartStore } from "../../store/cartStore";
import { formatCurrency } from "../../utils/format";

const FavouritesPage = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pendingId, setPendingId] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const addToCart = useCartStore((state) => state.addToCart);

  const loadFavourites = async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await client.get("/user/favourites");
      setItems(Array.isArray(data.favourites) ? data.favourites : []);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load favourites");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFavourites();
  }, []);

  const removeFavourite = async (foodItemId) => {
    setPendingId(foodItemId);
    try {
      await client.post("/user/favourites", { foodItemId });
      setItems((prev) => prev.filter((item) => item._id !== foodItemId));
      toast.success("Removed from favourites");
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not update favourites");
    } finally {
      setPendingId("");
    }
  };

  const onAddToCart = async (foodItemId) => {
    setPendingId(foodItemId);
    try {
      await addToCart(foodItemId, 1);
      toast.success("Added to cart");
      navigate("/cart");
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not add to cart");
    } finally {
      setPendingId("");
    }
  };

  if (loading) return <Loader text="Loading favourites..." />;

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold">Favourites</h1>

      {error && (
        <p className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">{error}</p>
      )}

      {!error && items.length === 0 && (
        <div className="rounded-xl border border-dashed border-white/20 p-8 text-center text-slate-300">
          You have no favourite items yet.
        </div>
      )}

      {items.length > 0 && (
        <div className="grid gap-4 md:grid-cols-3">
          {items.map((item) => (
            <article key={item._id} className="rounded-2xl border border-white/10 bg-slate-900 p-3">
              <SafeImage
                src={item.image}
                alt={item.name}
                className="h-36 w-full rounded-xl object-cover"
                loading="lazy"
              />
              <div className="mt-3">
                <h2 className="font-semibold">{item.name}</h2>
                <p className="text-sm text-slate-400">{item.restaurant?.name || "Partner Kitchen"}</p>
                <p className="mt-1 text-gokart-green">{formatCurrency(item.price)}</p>
                <div className="mt-3 flex gap-2">
                  <button
                    onClick={() => onAddToCart(item._id)}
                    disabled={pendingId === item._id}
                    className="w-full rounded-lg bg-gokart-orange px-3 py-2 text-sm text-white disabled:opacity-60"
                  >
                    Add to Cart
                  </button>
                  <button
                    onClick={() => removeFavourite(item._id)}
                    disabled={pendingId === item._id}
                    className="w-full rounded-lg border border-white/20 px-3 py-2 text-sm disabled:opacity-60"
                  >
                    Remove
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

export default FavouritesPage;
