import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Heart } from "lucide-react";
import toast from "react-hot-toast";
import client from "../../api/client";
import SafeImage from "../../components/common/SafeImage";
import { useAuth } from "../../context/AuthContext";
import { useCartStore } from "../../store/cartStore";

const heroImage =
  "https://images.unsplash.com/photo-1504674900247-0877df9cc836?q=80&w=1700&auto=format&fit=crop";

const pizzaSection = [
  {
    name: "Margherita Pizza",
    shop: "Stone Oven Co.",
    image:
      "https://images.unsplash.com/photo-1598023696416-0193a0bcd302?q=80&w=1200&auto=format&fit=crop"
  },
  {
    name: "Farmhouse Pizza",
    shop: "Pizza Barn",
    image:
      "https://images.unsplash.com/photo-1513104890138-7c749659a591?q=80&w=1200&auto=format&fit=crop"
  },
  {
    name: "Pepper Paneer Pizza",
    shop: "Slice District",
    image:
      "https://images.unsplash.com/photo-1604382355076-af4b0eb60143?q=80&w=1200&auto=format&fit=crop"
  }
];

const momosSection = [
  {
    name: "Tandoori Momos",
    shop: "Momo Point",
    image:
      "https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?q=80&w=1200&auto=format&fit=crop"
  },
  {
    name: "Steamed Veg Momos",
    shop: "Himalayan Bites",
    image:
      "https://www.iwmbuzz.com/wp-content/uploads/2022/01/the-easiest-way-to-prepare-delicious-chicken-cheese-momo.jpg"
  },
  {
    name: "Cheese Corn Momos",
    shop: "Wrap & Steam",
    image: "https://musteatfood.com/wp-content/uploads/2025/05/Chicken-Cheese-Momo-with-Herbs.jpg"
  }
];

const TOP_RESTAURANTS_FALLBACK = [
  {
    name: "Spice Symphony",
    rating: "4.9",
    cuisines: ["North Indian", "Kebabs"],
    image:
      "https://images.unsplash.com/photo-1559339352-11d035aa65de?q=80&w=1200&auto=format&fit=crop"
  },
  {
    name: "Olive & Oven",
    rating: "4.8",
    cuisines: ["Italian", "Continental"],
    image:
      "https://images.unsplash.com/photo-1424847651672-bf20a4b0982b?q=80&w=1200&auto=format&fit=crop"
  },
  {
    name: "Wok Republic",
    rating: "4.7",
    cuisines: ["Pan Asian", "Noodles"],
    image:
      "https://images.unsplash.com/photo-1552566626-52f8b828add9?q=80&w=1200&auto=format&fit=crop"
  },
  {
    name: "Saffron Table",
    rating: "4.8",
    cuisines: ["Modern Indian"],
    image:
      "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?q=80&w=1200&auto=format&fit=crop"
  }
];

const topFoods = [
  {
    name: "Butter Chicken",
    rating: "4.9",
    price: "Rs 320",
    image:
      "https://tse2.mm.bing.net/th/id/OIP.JK5NaVyloMQFazIWJJ_lRwHaLF?cb=thfvnextfalcon&rs=1&pid=ImgDetMain&o=7&rm=3"
  },
  {
    name: "Chicken Biryani",
    rating: "4.8",
    price: "Rs 280",
    image: "https://wallpaperaccess.com/full/1972917.jpg"
  },
  {
    name: "Schezwan Noodles",
    rating: "4.7",
    price: "Rs 210",
    image:
      "https://images.unsplash.com/photo-1617093727343-374698b1b08d?q=80&w=1200&auto=format&fit=crop"
  },
  {
    name: "Paneer Tikka",
    rating: "4.8",
    price: "Rs 260",
    image: "https://www.indianveggiedelight.com/wp-content/uploads/2021/08/air-fryer-paneer-tikka-featured.jpg"
  }
];

const recommendedFoods = [
  {
    name: "Chicken Biryani",
    shop: "Dum Royale",
    rating: "4.8",
    price: "Rs 280",
    image: "https://wallpaperaccess.com/full/1972917.jpg"
  },
  {
    name: "Butter Chicken",
    shop: "Punjabi Tadka",
    rating: "4.7",
    price: "Rs 320",
    image:
      "https://tse2.mm.bing.net/th/id/OIP.JK5NaVyloMQFazIWJJ_lRwHaLF?cb=thfvnextfalcon&rs=1&pid=ImgDetMain&o=7&rm=3"
  },
  {
    name: "Paneer Tikka",
    shop: "Grill Junction",
    rating: "4.6",
    price: "Rs 260",
    image: "https://www.indianveggiedelight.com/wp-content/uploads/2021/08/air-fryer-paneer-tikka-featured.jpg"
  },
  {
    name: "Masala Dosa",
    shop: "South Corner",
    rating: "4.7",
    price: "Rs 150",
    image:
      "https://tse4.mm.bing.net/th/id/OIP.BJwK1TGMGt8oxpDDN14FVwHaHa?cb=thfvnextfalcon&rs=1&pid=ImgDetMain&o=7&rm=3"
  },
  {
    name: "Dal Makhani",
    shop: "Desi Bowl",
    rating: "4.5",
    price: "Rs 210",
    image:
      "https://tse1.mm.bing.net/th/id/OIP.kEXgEnNOftqKuXi_QtEydgHaHa?cb=thfvnextfalcon&rs=1&pid=ImgDetMain&o=7&rm=3"
  },
  {
    name: "Chole Bhature",
    shop: "Delhi Snacks",
    rating: "4.6",
    price: "Rs 170",
    image:
      "https://static.vecteezy.com/system/resources/previews/015/933/043/large_2x/chole-bhature-is-a-north-indian-food-dish-a-combination-of-chana-masala-and-bhatura-or-puri-free-photo.jpg"
  },
  {
    name: "Hakka Noodles",
    shop: "Wok Republic",
    rating: "4.5",
    price: "Rs 210",
    image: "https://www.whiskaffair.com/wp-content/uploads/2020/03/Hakka-Noodles-2-3.jpg"
  },
  {
    name: "Veg Fried Rice",
    shop: "Wok Republic",
    rating: "4.4",
    price: "Rs 190",
    image:
      "https://tse1.mm.bing.net/th/id/OIP.Fcx8uUc8_SGPkWPdCPaRFAHaHa?cb=thfvnextfalcon&w=1200&h=1200&rs=1&pid=ImgDetMain&o=7&rm=3"
  },
  {
    name: "Tandoori Chicken",
    shop: "Flame House",
    rating: "4.8",
    price: "Rs 340",
    image: "https://www.kitchensanctuary.com/wp-content/uploads/2025/07/Tandoori-Chicken-Square-FS.jpg"
  },
  {
    name: "Chicken Shawarma",
    shop: "Arabian Rollz",
    rating: "4.6",
    price: "Rs 220",
    image:
      "https://1.bp.blogspot.com/-Lmxxa3snXOw/Xul3v_eFFPI/AAAAAAAA0T4/CwazWI4hxPUgaOPnUuElIKFu-uXMIibRgCLcBGAsYHQ/s1600/DSC07980.jpg"
  },
  {
    name: "Mutton Rogan Josh",
    shop: "Kashmir Kitchen",
    rating: "4.7",
    price: "Rs 360",
    image:
      "https://tse2.mm.bing.net/th/id/OIP.e5rhS3LwatOwGTOZ85MiawHaHa?cb=thfvnextfalcon&rs=1&pid=ImgDetMain&o=7&rm=3"
  },
  {
    name: "Palak Paneer",
    shop: "Green Leaf",
    rating: "4.5",
    price: "Rs 240",
    image:
      "https://tse4.mm.bing.net/th/id/OIP.2TgMlJkP-e98OfieQdAKrwHaHa?cb=thfvnextfalcon&rs=1&pid=ImgDetMain&o=7&rm=3"
  },
  {
    name: "Pav Bhaji",
    shop: "Mumbai Express",
    rating: "4.6",
    price: "Rs 160",
    image:
      "https://preview.redd.it/pav-bhaji-delicious-pav-bhaji-recipe-v0-379r3v3ss7fa1.jpg?auto=webp&s=5e788a8e3f04bc076f8f26eee934083f04fb75f5"
  },
  {
    name: "Idli Sambar",
    shop: "South Corner",
    rating: "4.4",
    price: "Rs 120",
    image:
      "https://static.vecteezy.com/system/resources/previews/015/933/612/large_2x/idly-sambar-or-idli-with-sambhar-and-green-red-chutney-popular-south-indian-breakfast-free-photo.jpg"
  },
  {
    name: "Kadai Paneer",
    shop: "Spice Symphony",
    rating: "4.5",
    price: "Rs 270",
    image:
      "https://tse4.mm.bing.net/th/id/OIP.mHaWku0S_NdT-oJnPqwepAHaHa?cb=thfvnextfalcon&w=1024&h=1024&rs=1&pid=ImgDetMain&o=7&rm=3"
  },
  {
    name: "Fish Curry",
    shop: "Coastal Pot",
    rating: "4.6",
    price: "Rs 330",
    image:
      "https://amazingfoodanddrink.com/wp-content/uploads/2025/03/Best-Fish-Curry-Recipe-with-Coconut-or-Spicy-Variations-5.jpg"
  },
  {
    name: "Chicken Korma",
    shop: "Nawab's Table",
    rating: "4.7",
    price: "Rs 310",
    image: "https://insanelygoodrecipes.com/wp-content/uploads/2024/10/chicken-korma-2.jpg"
  },
  {
    name: "Samosa Chaat",
    shop: "Street Cart",
    rating: "4.5",
    price: "Rs 140",
    image: "https://allwaysdelicious.com/wp-content/uploads/2022/10/samosa-chaat-sq-1-1024x1024.jpg"
  },
  {
    name: "Cheese Corn Momos",
    shop: "Wrap & Steam",
    rating: "4.6",
    price: "Rs 190",
    image: "https://musteatfood.com/wp-content/uploads/2025/05/Chicken-Cheese-Momo-with-Herbs.jpg"
  },
  {
    name: "Gulab Jamun",
    shop: "Sweet Cravings",
    rating: "4.8",
    price: "Rs 130",
    image:
      "https://tse2.mm.bing.net/th/id/OIP.povaUd1_FMyb0x0mjclU8gHaHY?cb=thfvnextfalcon&rs=1&pid=ImgDetMain&o=7&rm=3"
  }
];

const imageCardClass =
  "group overflow-hidden rounded-2xl border border-white/10 bg-slate-900/80 shadow-xl transition-transform duration-300 hover:-translate-y-1";

const normalizeFoodName = (value) => String(value || "").trim().toLowerCase().replace(/\s+/g, " ");

const FoodSection = ({
  title,
  cta,
  items,
  onAdd,
  onToggleFavourite,
  isFavourite,
  isActionable,
  getRestaurantLink,
  showShop = true,
  showPrice = false,
  gridClassName,
  forceActionable = false
}) => (
  <section className="space-y-4">
    <div className="flex items-end justify-between">
      <h2 className="text-2xl font-semibold text-white">{title}</h2>
      {cta}
    </div>
    <div className={gridClassName}>
      {items.map((item) => {
        const actionable = forceActionable ? true : isActionable(item.name);
        const favourite = isFavourite(item.name);
        const restaurantLink = getRestaurantLink(item.name);

        return (
          <article key={item.name} className={imageCardClass}>
            <SafeImage
              src={item.image}
              alt={item.name}
              className="h-44 w-full object-cover transition duration-500 group-hover:scale-105"
              loading="lazy"
            />
            <div className="p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-semibold">{item.name}</h3>
                {item.rating ? (
                  <span className="rounded-full bg-gokart-orange/20 px-2 py-1 text-xs text-gokart-orange">
                    {item.rating}
                  </span>
                ) : null}
              </div>
              {showShop && item.shop ? <p className="mt-1 text-sm text-slate-300">{item.shop}</p> : null}
              {showPrice && item.price ? (
                <p className="mt-1 text-sm font-semibold text-gokart-green">{item.price}</p>
              ) : null}
              <div className="mt-3 grid gap-2">
                <button
                  onClick={() => onAdd(item.name)}
                  disabled={false}
                  title={actionable ? "Add item to cart" : "Menu loading"}
                  className="w-full rounded-lg bg-gokart-orange px-3 py-2 text-sm font-semibold text-white disabled:opacity-60"
                >
                  Add To Cart
                </button>
                <button
                  onClick={() => onToggleFavourite(item.name)}
                  disabled={!actionable}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-white/20 px-3 py-2 text-sm disabled:opacity-60"
                >
                  <Heart size={16} className={favourite ? "fill-gokart-orange text-gokart-orange" : ""} />
                  {favourite ? "Saved" : "Add to Favourites"}
                </button>
                {restaurantLink && (
                  <Link to={restaurantLink} className="text-center text-xs text-gokart-orange">
                    View in restaurant menu
                  </Link>
                )}
              </div>
            </div>
          </article>
        );
      })}
    </div>
  </section>
);

const HomePage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addToCart } = useCartStore();
  const [catalogItems, setCatalogItems] = useState([]);
  const [topRestaurants, setTopRestaurants] = useState(TOP_RESTAURANTS_FALLBACK);
  const [favouriteIds, setFavouriteIds] = useState(new Set());

  useEffect(() => {
    const loadData = async () => {
      try {
        const [foodsResponse, restaurantsResponse] = await Promise.all([
          client.get("/public/foods?limit=200"),
          client.get("/public/restaurants")
        ]);

        setCatalogItems(foodsResponse.data.items || []);
        const restaurants = Array.isArray(restaurantsResponse.data?.data) ? restaurantsResponse.data.data : [];
        if (!restaurants.length) {
          setTopRestaurants(TOP_RESTAURANTS_FALLBACK);
          return;
        }

        setTopRestaurants(
          restaurants.slice(0, 4).map((restaurant) => ({
            _id: restaurant._id,
            name: restaurant.name,
            rating: Number(restaurant.rating || 4.2).toFixed(1),
            cuisines: restaurant.cuisines || [],
            image: restaurant.image,
            activeOffers: restaurant.activeOffers || []
          }))
        );
      } catch {
        setCatalogItems([]);
        setTopRestaurants(TOP_RESTAURANTS_FALLBACK);
      }
    };
    loadData();
  }, []);

  useEffect(() => {
    const loadFavourites = async () => {
      if (!user || user.role !== "user") {
        setFavouriteIds(new Set());
        return;
      }

      try {
        const { data } = await client.get("/user/favourites");
        const ids = new Set((data.favourites || []).map((item) => item._id));
        setFavouriteIds(ids);
      } catch {
        setFavouriteIds(new Set());
      }
    };

    loadFavourites();
  }, [user]);

  const catalogByName = useMemo(() => {
    const map = new Map();
    for (const item of catalogItems) {
      const key = normalizeFoodName(item.name);
      if (!key || map.has(key)) continue;
      map.set(key, item);
    }
    return map;
  }, [catalogItems]);

  const getCatalogItemByName = (foodName) => {
    const key = normalizeFoodName(foodName);
    if (!key) return null;

    const exact = catalogByName.get(key);
    if (exact) return exact;

    const partial = catalogItems.find((item) => normalizeFoodName(item.name).includes(key) || key.includes(normalizeFoodName(item.name)));
    return partial || null;
  };

  const isActionableByName = (foodName) => Boolean(getCatalogItemByName(foodName)?._id);

  const isFavouriteByName = (foodName) => {
    const item = getCatalogItemByName(foodName);
    return Boolean(item?._id && favouriteIds.has(item._id));
  };

  const getRestaurantLinkByName = (foodName) => {
    const item = getCatalogItemByName(foodName);
    const restaurantId =
      typeof item?.restaurant === "string" ? item.restaurant : item?.restaurant?._id;
    if (!restaurantId) return "";
    return item?._id
      ? `/restaurants/${restaurantId}?item=${encodeURIComponent(item._id)}`
      : `/restaurants/${restaurantId}`;
  };

  const resolveCatalogItemByName = async (foodName) => {
    const localMatch = getCatalogItemByName(foodName);
    if (localMatch?._id) return localMatch;

    try {
      const { data } = await client.get("/public/foods?limit=200");
      const items = Array.isArray(data?.items) ? data.items : [];
      setCatalogItems(items);

      const key = normalizeFoodName(foodName);
      const resolved =
        items.find((item) => normalizeFoodName(item.name) === key) ||
        items.find((item) => normalizeFoodName(item.name).includes(key) || key.includes(normalizeFoodName(item.name)));

      return resolved || null;
    } catch {
      return null;
    }
  };

  const handleAddByName = async (foodName) => {
    if (!user) {
      toast.error("Please login as user to add items");
      navigate("/login");
      return;
    }

    if (user.role !== "user") {
      toast.error("Switch to user account to place orders");
      return;
    }

    const match = await resolveCatalogItemByName(foodName);
    if (!match?._id) {
      toast.error("This item is currently unavailable for ordering");
      return;
    }

    try {
      await addToCart(match._id, 1);
      toast.success(`${foodName} added to cart`);
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not add to cart");
    }
  };

  const handleToggleFavouriteByName = async (foodName) => {
    if (!user) {
      toast.error("Please login as user to manage favourites");
      navigate("/login");
      return;
    }

    if (user.role !== "user") {
      toast.error("Switch to user account to use favourites");
      return;
    }

    const match = await resolveCatalogItemByName(foodName);
    if (!match?._id) {
      toast.error("This item is currently unavailable");
      return;
    }

    try {
      await client.post("/user/favourites", { foodItemId: match._id });
      setFavouriteIds((prev) => {
        const next = new Set(prev);
        if (next.has(match._id)) {
          next.delete(match._id);
          toast.success("Removed from favourites");
        } else {
          next.add(match._id);
          toast.success("Added to favourites");
        }
        return next;
      });
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not update favourites");
    }
  };

  return (
    <div className="space-y-10">
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl border border-white/10"
      >
        <SafeImage src={heroImage} alt="GoKart Hero" className="h-[420px] w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/50 to-transparent" />
        <div className="absolute left-6 top-8 max-w-xl md:left-8 md:top-10">
          <p className="text-sm uppercase tracking-[0.3em] text-gokart-orange">GoKart</p>
          <h1 className="mt-2 text-4xl font-bold leading-tight text-white md:text-6xl">
            Food that matches your mood.
          </h1>
          <p className="mt-4 text-slate-200">
            Discover trending dishes, top-rated kitchens, and curated food sections made for your cravings.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/restaurants"
              className="rounded-xl bg-gokart-orange px-5 py-3 font-semibold text-white shadow-glow"
            >
              Explore Restaurants
            </Link>
            <Link to="/ai" className="rounded-xl border border-white/30 px-5 py-3 text-white">
              What should I eat?
            </Link>
            <Link to="/mystery-box" className="rounded-xl border border-gokart-orange/60 px-5 py-3 text-gokart-orange">
              Try Mystery Box
            </Link>
          </div>
        </div>
      </motion.section>

      <FoodSection
        title="Pizza Picks"
        cta={
          <Link to="/restaurants" className="text-sm text-gokart-orange">
            View all
          </Link>
        }
        items={pizzaSection}
        onAdd={handleAddByName}
        onToggleFavourite={handleToggleFavouriteByName}
        isFavourite={isFavouriteByName}
        isActionable={isActionableByName}
        getRestaurantLink={getRestaurantLinkByName}
        showShop
        gridClassName="grid gap-4 md:grid-cols-3"
        forceActionable
      />

      <FoodSection
        title="Momos Specials"
        cta={
          <Link to="/restaurants" className="text-sm text-gokart-orange">
            View all
          </Link>
        }
        items={momosSection}
        onAdd={handleAddByName}
        onToggleFavourite={handleToggleFavouriteByName}
        isFavourite={isFavouriteByName}
        isActionable={isActionableByName}
        getRestaurantLink={getRestaurantLinkByName}
        showShop
        gridClassName="grid gap-4 md:grid-cols-3"
        forceActionable
      />

      <section className="space-y-4">
        <div className="flex items-end justify-between">
          <h2 className="text-2xl font-semibold text-white">Best Rated Restaurants</h2>
          <Link to="/restaurants" className="text-sm text-gokart-orange">
            View all
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {topRestaurants.map((item) => (
            <article key={item.name} className={imageCardClass}>
              <SafeImage
                src={item.image}
                alt={item.name}
                className="h-44 w-full object-cover transition duration-500 group-hover:scale-105"
                loading="lazy"
              />
              <div className="p-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold">{item.name}</h3>
                  <span className="rounded-full bg-gokart-orange/20 px-2 py-1 text-xs text-gokart-orange">
                    {item.rating}
                  </span>
                </div>
                <p className="mt-1 text-sm text-slate-300">{item.cuisines?.join(", ")}</p>
                {item.activeOffers?.length ? (
                  <p className="mt-1 text-xs text-gokart-green">Offer: {item.activeOffers[0].title}</p>
                ) : null}
                <Link
                  to={item._id ? `/restaurants/${item._id}` : "/restaurants"}
                  className="mt-3 inline-block rounded-lg bg-gokart-orange px-3 py-2 text-sm font-semibold text-white"
                >
                  View Menu
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      <FoodSection
        title="Best Rated Food"
        cta={
          <Link to="/restaurants" className="text-sm text-gokart-orange">
            Order now
          </Link>
        }
        items={topFoods}
        onAdd={handleAddByName}
        onToggleFavourite={handleToggleFavouriteByName}
        isFavourite={isFavouriteByName}
        isActionable={isActionableByName}
        getRestaurantLink={getRestaurantLinkByName}
        showPrice
        showShop={false}
        gridClassName="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        forceActionable
      />

      <FoodSection
        title="Recommended For You"
        cta={<span className="text-sm text-slate-300">{recommendedFoods.length} items</span>}
        items={recommendedFoods}
        onAdd={handleAddByName}
        onToggleFavourite={handleToggleFavouriteByName}
        isFavourite={isFavouriteByName}
        isActionable={isActionableByName}
        getRestaurantLink={getRestaurantLinkByName}
        showShop
        showPrice
        gridClassName="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
        forceActionable
      />
    </div>
  );
};

export default HomePage;
