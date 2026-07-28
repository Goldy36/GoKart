import SafeImage from "../common/SafeImage";
import { formatCurrency } from "../../utils/format";

const RecommendationCard = ({ item, onAddToCart, onToggleFavourite, isFavourite = false, busy = false }) => (
  <div className="rounded-2xl border border-white/10 bg-slate-900 p-3">
    <SafeImage src={item.image} alt={item.name} className="h-32 w-full rounded-xl object-cover" loading="lazy" />
    <h4 className="mt-2 font-semibold">{item.name}</h4>
    <p className="text-sm text-slate-400">{item.restaurant?.name}</p>
    <p className="mt-2 text-gokart-green">{formatCurrency(item.price)}</p>
    {item.aiReason && <p className="mt-1 text-xs text-slate-300">Why: {item.aiReason}</p>}

    {onAddToCart && onToggleFavourite && (
      <div className="mt-3 grid gap-2">
        <button
          onClick={() => onAddToCart(item)}
          disabled={busy}
          className="w-full rounded-lg bg-gokart-orange px-3 py-2 text-sm font-semibold text-white disabled:opacity-60"
        >
          Add To Cart
        </button>
        <button
          onClick={() => onToggleFavourite(item)}
          disabled={busy}
          className="w-full rounded-lg border border-white/20 px-3 py-2 text-sm disabled:opacity-60"
        >
          {isFavourite ? "Saved in Favourites" : "Add to Favourites"}
        </button>
      </div>
    )}
  </div>
);

export default RecommendationCard;
