import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Star, Clock3 } from "lucide-react";
import SafeImage from "../common/SafeImage";

const RestaurantCard = ({ restaurant }) => (
  <motion.div
    whileHover={{ y: -6 }}
    className="overflow-hidden rounded-2xl border border-white/10 bg-slate-900 shadow-xl"
  >
    <SafeImage src={restaurant.image} alt={restaurant.name} className="h-44 w-full object-cover" loading="lazy" />
    <div className="p-4">
      <h3 className="text-lg font-semibold text-white">{restaurant.name}</h3>
      <p className="mt-1 text-sm text-slate-400">{restaurant.cuisines?.join(" | ")}</p>
      {restaurant.activeOffers?.length ? (
        <p className="mt-1 text-xs text-gokart-green">Offer: {restaurant.activeOffers[0].title}</p>
      ) : null}
      <div className="mt-3 flex items-center gap-4 text-sm text-slate-200">
        <span className="inline-flex items-center gap-1">
          <Star size={14} className="text-gokart-orange" />
          {restaurant.rating}
        </span>
        <span className="inline-flex items-center gap-1">
          <Clock3 size={14} />
          {restaurant.avgDeliveryTime} min
        </span>
      </div>
      <Link to={`/restaurants/${restaurant._id}`} className="mt-4 inline-block rounded-lg bg-gokart-orange px-4 py-2 text-white">
        View Menu
      </Link>
    </div>
  </motion.div>
);

export default RestaurantCard;
