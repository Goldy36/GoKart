import { motion } from "framer-motion";
import { Heart } from "lucide-react";
import SafeImage from "../common/SafeImage";
import { formatCurrency } from "../../utils/format";

const FoodCard = ({ item, onAdd, onFav, highlighted = false }) => (
  <motion.div
    whileHover={{ scale: 1.02 }}
    className={`rounded-2xl border bg-slate-900 p-3 transition-all ${
      highlighted ? "border-gokart-orange shadow-glow" : "border-white/10"
    }`}
  >
    <SafeImage src={item.image} alt={item.name} className="h-32 w-full rounded-xl object-cover" loading="lazy" />
    <div className="mt-3">
      <div className="flex items-start justify-between gap-2">
        <h4 className="text-base font-semibold">{item.name}</h4>
        <button onClick={() => onFav(item._id)} className="text-slate-300 hover:text-gokart-orange">
          <Heart size={18} />
        </button>
      </div>
      <p className="mt-1 text-sm text-slate-400">{item.description}</p>
      <div className="mt-3 flex items-center justify-between">
        <p className="font-bold text-gokart-green">{formatCurrency(item.price)}</p>
        <button onClick={() => onAdd(item._id)} className="rounded-lg bg-gokart-orange px-3 py-1 text-white">
          Add
        </button>
      </div>
    </div>
  </motion.div>
);

export default FoodCard;
