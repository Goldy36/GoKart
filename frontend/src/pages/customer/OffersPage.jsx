import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import client from "../../api/client";
import Loader from "../../components/common/Loader";
import { formatCurrency } from "../../utils/format";

const formatDate = (value) => {
  if (!value) return "No expiry date";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "No expiry date" : date.toLocaleDateString();
};

const offerValue = (offer) => {
  if (offer.discountType === "percent") return `${offer.discountValue}% off`;
  if (offer.discountType === "flat") return `${formatCurrency(offer.discountValue)} off`;
  return "Free delivery";
};

const OffersPage = () => {
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadOffers = async () => {
      try {
        const { data } = await client.get("/public/restaurants");
        const availableOffers = (data.data || []).flatMap((restaurant) =>
          (restaurant.activeOffers || []).map((offer) => ({
            ...offer,
            restaurantId: restaurant._id,
            restaurantName: restaurant.name
          }))
        );
        setOffers(availableOffers);
      } catch (err) {
        setError(err.response?.data?.message || "Could not load available offers");
      } finally {
        setLoading(false);
      }
    };

    loadOffers();
  }, []);

  if (loading) return <Loader text="Finding available offers..." />;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm uppercase tracking-[0.25em] text-gokart-orange">GoKart Deals</p>
        <h1 className="mt-2 text-3xl font-bold">Available Offers</h1>
        <p className="mt-2 text-slate-400">Save more on your favourite restaurant orders.</p>
      </div>

      {error && <p className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">{error}</p>}

      {!error && !offers.length && (
        <div className="rounded-2xl border border-dashed border-white/20 p-10 text-center text-slate-300">
          No restaurant offers are available right now.
        </div>
      )}

      {offers.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {offers.map((offer) => (
            <article key={`${offer.restaurantId}-${offer._id || offer.title}`} className="rounded-2xl border border-gokart-green/30 bg-slate-900 p-5 shadow-xl">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm text-slate-400">{offer.restaurantName}</p>
                  <h2 className="mt-1 text-xl font-semibold text-white">{offer.title}</h2>
                </div>
                <span className="rounded-full bg-gokart-green/20 px-3 py-1 text-sm font-semibold text-gokart-green">
                  {offerValue(offer)}
                </span>
              </div>
              {offer.description && <p className="mt-3 text-sm text-slate-300">{offer.description}</p>}
              <div className="mt-4 space-y-1 text-sm text-slate-400">
                <p>Minimum order: {formatCurrency(offer.minOrder || 0)}</p>
                <p>Valid through: {formatDate(offer.endsAt)}</p>
              </div>
              {offer.code ? (
                <p className="mt-4 rounded-lg border border-gokart-orange/30 bg-gokart-orange/10 px-3 py-2 text-sm text-gokart-orange">
                  Use code: <strong>{offer.code}</strong>
                </p>
              ) : (
                <p className="mt-4 rounded-lg border border-gokart-green/30 bg-gokart-green/10 px-3 py-2 text-sm text-gokart-green">
                  Applied automatically at checkout
                </p>
              )}
              <Link to={`/restaurants/${offer.restaurantId}`} className="mt-4 inline-block rounded-lg bg-gokart-orange px-4 py-2 text-sm font-semibold text-white">
                View Restaurant
              </Link>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

export default OffersPage;
