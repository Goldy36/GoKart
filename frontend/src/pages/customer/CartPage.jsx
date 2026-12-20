import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import client from "../../api/client";
import { useCartStore } from "../../store/cartStore";
import Loader from "../../components/common/Loader";
import SafeImage from "../../components/common/SafeImage";
import { formatCurrency, formatTime } from "../../utils/format";
import { resolveFoodItemToppings } from "../../utils/customizations";

const CartPage = () => {
  const { cart, loading, fetchCart, removeFromCart, updateCartItemQuantity } = useCartStore();
  const [addresses, setAddresses] = useState([]);
  const [addressId, setAddressId] = useState("");
  const [estimate, setEstimate] = useState(null);
  const [promos, setPromos] = useState([]);
  const [promoInput, setPromoInput] = useState("");
  const [appliedPromo, setAppliedPromo] = useState("");
  const [placing, setPlacing] = useState(false);
  const [initializing, setInitializing] = useState(true);
  const [updatingItemId, setUpdatingItemId] = useState("");
  const [itemCustomizations, setItemCustomizations] = useState({});
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    const initialize = async () => {
      setInitializing(true);
      try {
        await fetchCart();
        const [profileResponse, promoResponse] = await Promise.all([
          client.get("/auth/me"),
          client.get("/user/cart/promos")
        ]);

        if (!active) return;

        const userAddresses = profileResponse.data.user.addresses || [];
        setAddresses(userAddresses);
        setAddressId(userAddresses?.[0]?._id || "");
        setPromos(Array.isArray(promoResponse.data?.promos) ? promoResponse.data.promos : []);
      } catch (err) {
        if (!active) return;
        setPromos([]);
        toast.error(err.response?.data?.message || "Could not load cart details");
      } finally {
        if (active) setInitializing(false);
      }
    };

    initialize();
    return () => {
      active = false;
    };
  }, [fetchCart]);

  useEffect(() => {
    let active = true;
    const loadEstimate = async () => {
      if (!addressId || !cart.items?.length) {
        setEstimate(null);
        return;
      }

      try {
        const params = new URLSearchParams({ addressId });
        if (appliedPromo) params.set("promoCode", appliedPromo);
        const itemCustomizationsPayload = (cart.items || [])
          .map((item) => {
            const foodItemId = item.foodItem._id;
            const customization = itemCustomizations[foodItemId];
            if (!customization) return null;

            const toppings = (customization.toppings || [])
              .map((entry) => ({
                name: String(entry.name || "").trim(),
                quantity: Number(entry.quantity || 1)
              }))
              .filter((entry) => entry.name && Number.isInteger(entry.quantity) && entry.quantity > 0);

            const specialInstructions = String(customization.specialInstructions || "").trim();
            if (!toppings.length && !specialInstructions) return null;

            return {
              foodItemId,
              toppings,
              specialInstructions: specialInstructions || undefined
            };
          })
          .filter(Boolean);
        if (itemCustomizationsPayload.length) {
          params.set("itemCustomizations", JSON.stringify(itemCustomizationsPayload));
        }
        const { data } = await client.get(`/user/cart/estimate?${params.toString()}`);
        if (active) setEstimate(data.estimate);
      } catch (err) {
        if (!active) return;
        if (appliedPromo) {
          toast.error(err.response?.data?.message || "Promo code could not be applied");
          setAppliedPromo("");
        } else {
          setEstimate(null);
        }
      }
    };

    loadEstimate();

    return () => {
      active = false;
    };
  }, [addressId, cart.items, appliedPromo, itemCustomizations]);

  useEffect(() => {
    const validIds = new Set((cart.items || []).map((item) => item.foodItem._id));
    setItemCustomizations((prev) => {
      const next = {};
      Object.keys(prev).forEach((foodItemId) => {
        if (validIds.has(foodItemId)) next[foodItemId] = prev[foodItemId];
      });
      return next;
    });
  }, [cart.items]);

  const subtotal = useMemo(
    () => (cart.items || []).reduce((sum, item) => sum + item.foodItem.price * item.quantity, 0),
    [cart.items]
  );
  const toppingsTotal = useMemo(() => {
    return (cart.items || []).reduce((sum, item) => {
      const options = resolveFoodItemToppings(item.foodItem);
      if (!options.length) return sum;

      const optionByKey = new Map(options.map((option) => [option.key, option]));
      const selectedToppings = itemCustomizations[item.foodItem._id]?.toppings || [];
      const itemAddonTotal = selectedToppings.reduce((entrySum, topping) => {
        const key = String(topping.name || "").toLowerCase();
        const option = optionByKey.get(key);
        if (!option) return entrySum;
        const quantity = Number(topping.quantity || 1);
        const safeQuantity = Number.isInteger(quantity) && quantity > 0 ? quantity : 1;
        return entrySum + Number(option.price || 0) * safeQuantity;
      }, 0);
      return sum + itemAddonTotal;
    }, 0);
  }, [cart.items, itemCustomizations]);
  const subtotalWithToppings = subtotal + toppingsTotal;
  const estimatedTotal = estimate?.total ?? subtotalWithToppings;

  const applyPromo = () => {
    const code = promoInput.trim().toUpperCase();
    if (!code) {
      toast.error("Enter a promo code");
      return;
    }
    setAppliedPromo(code);
    toast.success(`Applying ${code}...`);
  };

  const clearPromo = () => {
    setAppliedPromo("");
    setPromoInput("");
    toast("Promo removed");
  };

  const handleCartUpdate = async (foodItemId, updateFn) => {
    setUpdatingItemId(foodItemId);
    try {
      await updateFn();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not update cart item");
    } finally {
      setUpdatingItemId("");
    }
  };

  const increaseQty = async (foodItemId, currentQuantity) => {
    await handleCartUpdate(foodItemId, () => updateCartItemQuantity(foodItemId, currentQuantity + 1));
  };

  const decreaseQty = async (foodItemId, currentQuantity) => {
    await handleCartUpdate(foodItemId, async () => {
      if (currentQuantity <= 1) {
        await removeFromCart(foodItemId);
        return;
      }
      await updateCartItemQuantity(foodItemId, currentQuantity - 1);
    });
  };

  const setToppingEnabled = (foodItemId, topping, enabled) => {
    setItemCustomizations((prev) => {
      const current = prev[foodItemId] || { toppings: [], specialInstructions: "" };
      const currentToppings = Array.isArray(current.toppings) ? current.toppings : [];
      const exists = currentToppings.find((entry) => entry.name.toLowerCase() === topping.key);
      let nextToppings = currentToppings;

      if (enabled && !exists) {
        nextToppings = [...currentToppings, { name: topping.name, quantity: 1 }];
      } else if (!enabled && exists) {
        nextToppings = currentToppings.filter((entry) => entry.name.toLowerCase() !== topping.key);
      }

      return {
        ...prev,
        [foodItemId]: { ...current, toppings: nextToppings }
      };
    });
  };

  const setToppingQuantity = (foodItemId, topping, value) => {
    const parsed = Number(value);
    const quantity = Number.isInteger(parsed) ? parsed : 1;
    const clamped = Math.max(1, Math.min(topping.maxQuantity, quantity));

    setItemCustomizations((prev) => {
      const current = prev[foodItemId] || { toppings: [], specialInstructions: "" };
      const currentToppings = Array.isArray(current.toppings) ? current.toppings : [];
      const nextToppings = currentToppings.map((entry) =>
        entry.name.toLowerCase() === topping.key ? { ...entry, quantity: clamped } : entry
      );

      return {
        ...prev,
        [foodItemId]: { ...current, toppings: nextToppings }
      };
    });
  };

  const setSpecialInstructions = (foodItemId, value) => {
    setItemCustomizations((prev) => {
      const current = prev[foodItemId] || { toppings: [], specialInstructions: "" };
      return {
        ...prev,
        [foodItemId]: { ...current, specialInstructions: value.slice(0, 250) }
      };
    });
  };

  const placeOrder = async () => {
    if (!addressId) {
      toast.error("Please add/select address in profile.");
      return;
    }

    setPlacing(true);
    try {
      const payload = { addressId };
      const itemCustomizationsPayload = (cart.items || [])
        .map((item) => {
          const foodItemId = item.foodItem._id;
          const customization = itemCustomizations[foodItemId];
          if (!customization) return null;

          const toppings = (customization.toppings || [])
            .map((entry) => ({
              name: String(entry.name || "").trim(),
              quantity: Number(entry.quantity || 1)
            }))
            .filter((entry) => entry.name && Number.isInteger(entry.quantity) && entry.quantity > 0);

          const specialInstructions = String(customization.specialInstructions || "").trim();
          if (!toppings.length && !specialInstructions) return null;

          return {
            foodItemId,
            toppings,
            specialInstructions: specialInstructions || undefined
          };
        })
        .filter(Boolean);

      if (itemCustomizationsPayload.length) payload.itemCustomizations = itemCustomizationsPayload;
      if (appliedPromo) payload.promoCode = appliedPromo;
      const { data } = await client.post("/user/orders", payload);
      toast.success("Order placed");
      navigate(`/checkout/${data.order._id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not place order");
    } finally {
      setPlacing(false);
    }
  };

  if (loading || initializing) return <Loader text="Loading your cart..." />;

  return (
    <div className="grid gap-6 md:grid-cols-[2fr_1fr]">
      <div className="space-y-3">
        <h1 className="text-3xl font-bold">Cart</h1>
        {cart.items?.length ? (
          cart.items.map((item) => {
            const isUpdating = updatingItemId === item.foodItem._id;
            const toppingOptions = resolveFoodItemToppings(item.foodItem);
            const customization = itemCustomizations[item.foodItem._id] || { toppings: [], specialInstructions: "" };
            const selectedToppings = Array.isArray(customization.toppings) ? customization.toppings : [];
            return (
              <div
                key={item.foodItem._id}
                className="rounded-xl border border-white/10 bg-slate-900 p-3"
              >
                <div className="flex items-center gap-3">
                  <SafeImage
                    src={item.foodItem.image}
                    alt={item.foodItem.name}
                    className="h-20 w-20 rounded-lg object-cover"
                    loading="lazy"
                  />
                  <div className="flex-1">
                    <p className="font-semibold">{item.foodItem.name}</p>
                    <p className="text-sm text-slate-400">
                      {formatCurrency(item.foodItem.price)} x {item.quantity}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => decreaseQty(item.foodItem._id, item.quantity)}
                      disabled={isUpdating || placing}
                      className="rounded-md border border-white/20 px-2 py-1 disabled:opacity-60"
                    >
                      -
                    </button>
                    <span className="min-w-6 text-center">{item.quantity}</span>
                    <button
                      onClick={() => increaseQty(item.foodItem._id, item.quantity)}
                      disabled={isUpdating || placing}
                      className="rounded-md border border-white/20 px-2 py-1 disabled:opacity-60"
                    >
                      +
                    </button>
                  </div>
                  <button
                    onClick={() => handleCartUpdate(item.foodItem._id, () => removeFromCart(item.foodItem._id))}
                    disabled={isUpdating || placing}
                    className="rounded-lg border border-white/20 px-3 py-1 disabled:opacity-60"
                  >
                    {isUpdating ? "Updating..." : "Remove"}
                  </button>
                </div>

                {toppingOptions.length > 0 && (
                  <div className="mt-3 rounded-lg border border-white/10 bg-black/20 p-3">
                    <p className="text-sm font-semibold">Add toppings</p>
                    <p className="mt-1 text-xs text-slate-400">
                      Custom quantity and special instructions are available for this item at buy now.
                    </p>
                    <div className="mt-2 grid gap-2 md:grid-cols-2">
                      {toppingOptions.map((option) => {
                        const selected = selectedToppings.find(
                          (entry) => entry.name.toLowerCase() === option.key
                        );
                        return (
                          <div key={`${item.foodItem._id}-${option.key}`} className="rounded border border-white/10 p-2">
                            <label className="flex items-center gap-2 text-sm">
                              <input
                                type="checkbox"
                                checked={Boolean(selected)}
                                onChange={(e) => setToppingEnabled(item.foodItem._id, option, e.target.checked)}
                                disabled={placing}
                              />
                              <span>
                                {option.name}
                                {option.price > 0 ? ` (+${formatCurrency(option.price)})` : ""}
                              </span>
                            </label>
                            {selected && (
                              <div className="mt-2 flex items-center gap-2">
                                <span className="text-xs text-slate-400">Custom quantity</span>
                                <input
                                  type="number"
                                  min="1"
                                  max={option.maxQuantity}
                                  className="w-20 rounded border border-white/15 bg-black/20 px-2 py-1 text-sm"
                                  value={selected.quantity}
                                  onChange={(e) => setToppingQuantity(item.foodItem._id, option, e.target.value)}
                                  disabled={placing}
                                />
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                    <textarea
                      className="mt-3 w-full rounded-lg border border-white/15 bg-black/20 px-3 py-2 text-sm"
                      placeholder="Special instructions (example: less spicy, pack separately)"
                      value={customization.specialInstructions || ""}
                      onChange={(e) => setSpecialInstructions(item.foodItem._id, e.target.value)}
                      rows={2}
                      disabled={placing}
                    />
                  </div>
                )}
              </div>
            );
          })
        ) : (
          <p className="rounded-xl border border-dashed border-white/20 p-8 text-center text-slate-300">
            Your cart is empty.
          </p>
        )}
      </div>

      <div className="h-fit rounded-2xl border border-white/10 bg-slate-900 p-4">
        <h3 className="text-xl font-bold">Checkout Summary</h3>
        <p className="mt-2 text-slate-300">Base Subtotal: {formatCurrency(subtotal)}</p>
        {toppingsTotal > 0 && <p className="text-slate-300">Toppings: {formatCurrency(toppingsTotal)}</p>}
        <p className="text-slate-300">Subtotal: {formatCurrency(estimate?.subtotal ?? subtotalWithToppings)}</p>

        {estimate && (
          <div className="mt-2 rounded-lg border border-white/10 bg-black/20 p-2 text-sm text-slate-300">
            <p>Delivery Fee: {formatCurrency(estimate.deliveryFee)}</p>
            <p>Taxes: {formatCurrency(estimate.taxes)}</p>
            <p className="text-gokart-green">Discount: -{formatCurrency(estimate.discount || 0)}</p>
            <p className="font-semibold text-white">Total: {formatCurrency(estimate.total)}</p>
            <p className="mt-1">Estimated Delivery: {estimate.etaMinutes} min</p>
            <p>ETA Time: {formatTime(estimate.etaAt)}</p>
            <p>Distance: {estimate.distanceKm} km</p>
            <p className="text-xs text-slate-400">Accuracy: {estimate.confidence}</p>
            {estimate.promo?.code && (
              <p className="mt-1 text-xs text-gokart-orange">
                Promo Applied: {estimate.promo.code} ({estimate.promo.label})
              </p>
            )}
            {!estimate.promo?.code && estimate.promo?.label && (
              <p className="mt-1 text-xs text-gokart-orange">
                Restaurant Offer Applied: {estimate.promo.label}
              </p>
            )}
          </div>
        )}

        <div className="mt-3 rounded-lg border border-white/10 bg-black/20 p-3">
          <p className="text-xs uppercase tracking-wider text-slate-400">Promo Code</p>
          <div className="mt-2 flex gap-2">
            <input
              className="w-full rounded-lg border border-white/15 bg-black/20 px-3 py-2"
              value={promoInput}
              onChange={(e) => setPromoInput(e.target.value)}
              placeholder="Enter promo (e.g. WELCOME50)"
            />
            <button onClick={applyPromo} className="rounded-lg bg-gokart-green px-3 py-2 text-black">
              Apply
            </button>
          </div>
          {appliedPromo ? (
            <button onClick={clearPromo} className="mt-2 text-xs text-gokart-orange">
              Remove applied promo ({appliedPromo})
            </button>
          ) : null}
          {promos.length > 0 && (
            <div className="mt-3 space-y-1 text-xs text-slate-300">
              {promos.map((promo) => (
                <p key={`${promo.code || "restaurant-offer"}-${promo.label}`}>
                  {promo.code ? `${promo.code}: ` : "Automatic offer: "}{promo.label}
                </p>
              ))}
            </div>
          )}
        </div>

        <select
          className="mt-3 w-full rounded-lg border border-white/15 bg-black/20 px-3 py-2"
          value={addressId}
          onChange={(e) => setAddressId(e.target.value)}
          disabled={!addresses.length}
        >
          {addresses.length ? (
            addresses.map((a) => (
              <option key={a._id} value={a._id}>
                {a.line1}, {a.city}
              </option>
            ))
          ) : (
            <option value="">No address found. Add one in Profile.</option>
          )}
        </select>

        <button
          onClick={placeOrder}
          disabled={!cart.items?.length || placing || !addressId}
          className="mt-4 w-full rounded-lg bg-gokart-orange py-2 text-white disabled:opacity-60"
        >
          {placing ? "Placing..." : `Place Order (${formatCurrency(estimatedTotal)})`}
        </button>
      </div>
    </div>
  );
};

export default CartPage;
