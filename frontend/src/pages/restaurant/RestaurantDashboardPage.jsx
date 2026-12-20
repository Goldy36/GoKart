import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { Navigate, useNavigate } from "react-router-dom";
import client from "../../api/client";
import socket from "../../api/socket";
import Loader from "../../components/common/Loader";
import { useAuth } from "../../context/AuthContext";
import { formatCurrency } from "../../utils/format";

const initialRestaurantForm = {
  name: "",
  ownerName: "",
  ownerEmail: "",
  description: "",
  image: "",
  logoImage: "",
  bannerImage: "",
  foodImages: "",
  cuisines: "",
  address: "",
  city: "",
  state: "",
  pincode: "",
  contactPhone: "",
  gstNumber: "",
  fssaiNumber: "",
  openingTime: "",
  closingTime: "",
  deliveryRadiusKm: 5,
  averagePreparationTime: 25,
  avgDeliveryTime: 30,
  minOrder: 100,
  offers: ""
};

const initialMenuItem = {
  name: "",
  description: "",
  image: "",
  category: "",
  price: "",
  discountPrice: "",
  cuisine: "",
  ingredients: "",
  calories: "",
  stockQuantity: "",
  lowStockThreshold: "",
  isVeg: false,
  isAvailable: true,
  tasteTags: "",
  moodTags: ""
};

const initialOfferForm = {
  title: "",
  code: "",
  description: "",
  campaignType: "regular",
  discountType: "percent",
  discountValue: 10,
  minOrder: 0,
  startsAt: "",
  endsAt: ""
};

const toOfferArray = (raw) =>
  String(raw || "")
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => {
      const [titlePart, valuePart] = entry.split(":");
      const title = String(titlePart || "").trim();
      const discountValue = Number(String(valuePart || "").trim());
      return {
        title,
        discountType: "percent",
        discountValue: Number.isFinite(discountValue) ? discountValue : 0
      };
    })
    .filter((offer) => offer.title);

const RestaurantDashboardPage = () => {
  const { user, loading: authLoading, logout } = useAuth();
  const navigate = useNavigate();
  const isRestaurantUser = user?.role === "restaurantOwner" || user?.role === "restaurant";

  const [dashboard, setDashboard] = useState(null);
  const [orders, setOrders] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [ratingAnalytics, setRatingAnalytics] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [feedbacks, setFeedbacks] = useState([]);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [error, setError] = useState("");
  const [restaurantForm, setRestaurantForm] = useState(initialRestaurantForm);
  const [menuItem, setMenuItem] = useState(initialMenuItem);
  const [offerForm, setOfferForm] = useState(initialOfferForm);
  const [savingRestaurant, setSavingRestaurant] = useState(false);
  const [savingItem, setSavingItem] = useState(false);
  const [savingOffer, setSavingOffer] = useState(false);
  const [savingReplyId, setSavingReplyId] = useState("");
  const [replyDrafts, setReplyDrafts] = useState({});
  const [onboardingStep, setOnboardingStep] = useState(1);
  const [showRestaurantForm, setShowRestaurantForm] = useState(false);
  const [updatingOrderId, setUpdatingOrderId] = useState("");

  const resetDashboardState = () => {
    setDashboard(null);
    setOrders([]);
    setMenuItems([]);
    setReviews([]);
    setRatingAnalytics(null);
    setNotifications([]);
    setFeedbacks([]);
  };

  const load = useCallback(async () => {
    setError("");
    setDashboardLoading(true);
    try {
      const [dashRes, orderRes, feedbackRes, menuRes, reviewsRes, notificationRes] = await Promise.all([
        client.get("/restaurant/dashboard"),
        client.get("/restaurant/orders").catch(() => ({ data: { orders: [] } })),
        client.get("/restaurant/feedback").catch(() => ({ data: { feedbacks: [] } })),
        client.get("/restaurant/food-items").catch(() => ({ data: { items: [] } })),
        client.get("/restaurant/reviews").catch(() => ({ data: { reviews: [], analytics: null } })),
        client.get("/restaurant/notifications").catch(() => ({ data: { notifications: [] } }))
      ]);
      setDashboard(dashRes.data.data);
      setOrders(orderRes.data.orders || []);
      setFeedbacks(feedbackRes.data.feedbacks || []);
      setMenuItems(menuRes.data.items || []);
      setReviews(reviewsRes.data.reviews || []);
      setRatingAnalytics(reviewsRes.data.analytics || null);
      setNotifications(notificationRes.data.notifications || []);

      if (dashRes.data?.data?.restaurant) {
        const restaurant = dashRes.data.data.restaurant;
        setShowRestaurantForm(false);
        setRestaurantForm((prev) => ({
          ...prev,
          name: restaurant.name || "",
          ownerName: restaurant.ownerName || "",
          ownerEmail: restaurant.ownerEmail || "",
          description: restaurant.description || "",
          image: restaurant.image || "",
          logoImage: restaurant.logoImage || "",
          bannerImage: restaurant.bannerImage || "",
          foodImages: Array.isArray(restaurant.foodImages) ? restaurant.foodImages.join(", ") : "",
          cuisines: Array.isArray(restaurant.cuisines) ? restaurant.cuisines.join(", ") : "",
          address: restaurant.address || "",
          city: restaurant.city || "",
          state: restaurant.state || "",
          pincode: restaurant.pincode || "",
          contactPhone: restaurant.contactPhone || "",
          gstNumber: restaurant.gstNumber || "",
          fssaiNumber: restaurant.fssaiNumber || "",
          openingTime: restaurant.openingTime || "",
          closingTime: restaurant.closingTime || "",
          deliveryRadiusKm: restaurant.deliveryRadiusKm || 5,
          averagePreparationTime: restaurant.averagePreparationTime || 25,
          avgDeliveryTime: restaurant.avgDeliveryTime || 30,
          minOrder: restaurant.minOrder || 100
        }));
      } else {
        setShowRestaurantForm(true);
      }
    } catch (err) {
      const status = err.response?.status;
      const message = err.response?.data?.message || "Could not load dashboard";
      if (status === 401 || status === 403) {
        logout();
        resetDashboardState();
        navigate("/restaurant/login", { replace: true });
      } else {
        setError(message);
        resetDashboardState();
      }
    } finally {
      setDashboardLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;

    if (!isRestaurantUser) {
      setDashboardLoading(false);
      setError("");
      resetDashboardState();
      return;
    }

    load();
  }, [authLoading, isRestaurantUser, load]);

  useEffect(() => {
    if (!dashboard?.restaurant?._id) return;

    socket.connect();
    const onNew = () => {
      toast.success("New order received");
      load();
    };
    const onNotification = (notification) => {
      toast(notification?.title || "New notification");
      load();
    };

    socket.on("restaurant:new-order", onNew);
    socket.on("order:update", onNew);
    socket.on("restaurant:notification", onNotification);

    return () => {
      socket.disconnect();
      socket.off("restaurant:new-order", onNew);
      socket.off("order:update", onNew);
      socket.off("restaurant:notification", onNotification);
    };
  }, [dashboard?.restaurant?._id]);

  const handlePortalLogout = async () => {
    try { await logout(); } catch { return toast.error("Sign out failed. Please retry."); }
    resetDashboardState();
    setError("");
    navigate("/restaurant/login", { replace: true });
  };

  const saveRestaurantProfile = async () => {
    if (!restaurantForm.name.trim() || !restaurantForm.address.trim()) {
      toast.error("Restaurant name and address are required");
      return;
    }
    setSavingRestaurant(true);
    try {
      const payload = {
        ...restaurantForm,
        cuisines: restaurantForm.cuisines
          .split(",")
          .map((entry) => entry.trim())
          .filter(Boolean),
        avgDeliveryTime: Number(restaurantForm.avgDeliveryTime || 30),
        minOrder: Number(restaurantForm.minOrder || 0)
      };
      const offers = toOfferArray(restaurantForm.offers);
      if (offers.length) payload.offers = offers;

      const { data } = await client.post("/restaurant/profile", payload);
      toast.success(dashboard?.needsOnboarding ? "Restaurant created" : "Restaurant profile updated");
      if (data?.portalCredentials?.portalLoginId && data?.portalCredentials?.password) {
        toast.success(
          `Portal ID: ${data.portalCredentials.portalLoginId} | Password: ${data.portalCredentials.password}`
        );
      }
      setRestaurantForm((prev) => ({ ...prev, offers: "" }));
      await load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not save restaurant profile");
    } finally {
      setSavingRestaurant(false);
    }
  };

  const addItem = async () => {
    if (!menuItem.name.trim() || Number(menuItem.price) <= 0) {
      toast.error("Food name and price are required");
      return;
    }

    setSavingItem(true);
    try {
      await client.post("/restaurant/food-items", {
        ...menuItem,
        price: Number(menuItem.price),
        discountPrice: Number(menuItem.discountPrice || 0),
        calories: Number(menuItem.calories || 0),
        stockQuantity: Number(menuItem.stockQuantity || 0),
        lowStockThreshold: Number(menuItem.lowStockThreshold || 0),
        ingredients: menuItem.ingredients
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        tasteTags: menuItem.tasteTags
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        moodTags: menuItem.moodTags
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      });
      toast.success("Food item added");
      setMenuItem(initialMenuItem);
      await load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not add food item");
    } finally {
      setSavingItem(false);
    }
  };

  const addOffer = async () => {
    if (!offerForm.title.trim()) {
      toast.error("Offer title is required");
      return;
    }
    setSavingOffer(true);
    try {
      await client.post("/restaurant/offers", {
        ...offerForm,
        discountValue: Number(offerForm.discountValue || 0),
        minOrder: Number(offerForm.minOrder || 0),
        startsAt: offerForm.startsAt || undefined,
        endsAt: offerForm.endsAt || undefined
      });
      toast.success("Offer published");
      setOfferForm(initialOfferForm);
      await load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not create offer");
    } finally {
      setSavingOffer(false);
    }
  };

  const deleteOffer = async (offerId) => {
    try {
      await client.delete(`/restaurant/offers/${offerId}`);
      toast.success("Offer deleted");
      await load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not delete offer");
    }
  };

  const removeMenuItem = async (foodItemId) => {
    try {
      await client.delete(`/restaurant/food-items/${foodItemId}`);
      toast.success("Menu item deleted");
      await load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not delete menu item");
    }
  };

  const toggleMenuItem = async (foodItemId) => {
    try {
      await client.patch(`/restaurant/food-items/${foodItemId}/toggle`);
      toast.success("Availability updated");
      await load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not update availability");
    }
  };

  const quickEditPrice = async (foodItemId, currentPrice) => {
    const entered = window.prompt("Enter new price", String(currentPrice || ""));
    if (entered === null) return;
    const price = Number(entered);
    if (!Number.isFinite(price) || price <= 0) {
      toast.error("Please enter a valid price");
      return;
    }
    try {
      await client.put(`/restaurant/food-items/${foodItemId}`, { price });
      toast.success("Price updated");
      await load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not update price");
    }
  };

  const submitReviewReply = async (reviewId) => {
    const text = String(replyDrafts[reviewId] || "").trim();
    if (!text) {
      toast.error("Reply cannot be empty");
      return;
    }
    setSavingReplyId(reviewId);
    try {
      await client.post(`/restaurant/reviews/${reviewId}/reply`, { reply: text });
      toast.success("Reply posted");
      setReplyDrafts((prev) => ({ ...prev, [reviewId]: "" }));
      await load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not post reply");
    } finally {
      setSavingReplyId("");
    }
  };

  const markNotificationAsRead = async (notificationId) => {
    try {
      await client.patch(`/restaurant/notifications/${notificationId}/read`);
      setNotifications((prev) =>
        prev.map((notification) =>
          notification._id === notificationId ? { ...notification, read: true } : notification
        )
      );
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not update notification");
    }
  };

  const updateStatus = async (orderId, status) => {
    setUpdatingOrderId(orderId);
    try {
      await client.patch(`/restaurant/orders/${orderId}/status`, { status });
      toast.success(`Order moved to ${status}`);
      await load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not update status");
    } finally {
      setUpdatingOrderId("");
    }
  };

  const dailyPerformance = useMemo(() => dashboard?.charts?.dailyPerformance || [], [dashboard?.charts]);
  const maxChartRevenue = useMemo(
    () => Math.max(1, ...dailyPerformance.map((entry) => Number(entry.revenue || 0))),
    [dailyPerformance]
  );

  if (authLoading || (isRestaurantUser && !dashboard && !error)) {
    return <Loader text="Loading restaurant portal..." />;
  }

  if (!isRestaurantUser) {
    return <Navigate to="/restaurant/login" replace />;
  }

  if (!dashboard && error) {
    return (
      <div className="space-y-4">
        <h1 className="text-3xl font-bold">Restaurant Portal</h1>
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">
          <p>{error || "Could not load dashboard"}</p>
          <div className="mt-3 flex flex-wrap gap-3">
            <button onClick={load} className="rounded-lg bg-gokart-orange px-4 py-2 text-white">
              Retry
            </button>
            <button onClick={handlePortalLogout} className="rounded-lg border border-white/20 px-4 py-2 text-white">
              Back to Portal Login
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Restaurant Portal</h1>
        <button onClick={handlePortalLogout} className="rounded-lg border border-white/20 px-4 py-2 text-sm text-white">
          Log Out
        </button>
      </div>

      {error && (
        <p className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">{error}</p>
      )}

      <div className="rounded-2xl border border-white/10 bg-slate-900 p-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-semibold">
            {dashboard?.needsOnboarding ? "Add Restaurant" : "Restaurant Details"}
          </h2>
          <button
            onClick={() => setShowRestaurantForm((prev) => !prev)}
            className="rounded-lg border border-white/20 px-3 py-2 text-sm"
          >
            {showRestaurantForm ? "Hide Form" : "Add / Edit Restaurant"}
          </button>
        </div>
        {showRestaurantForm && (
          <>
        <div className="mt-3 flex flex-wrap gap-2 text-xs">
          {[
            [1, "Basic Details"],
            [2, "Business Details"],
            [3, "Media"],
            [4, "Menu + Offers"]
          ].map(([step, label]) => (
            <button
              key={step}
              onClick={() => setOnboardingStep(step)}
              className={`rounded-full px-3 py-1 ${
                onboardingStep === step ? "bg-gokart-orange text-white" : "border border-white/20 text-slate-300"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        {onboardingStep === 1 && (
          <div className="mt-3 grid gap-2 md:grid-cols-2">
            {[
              ["name", "Restaurant Name"],
              ["ownerName", "Owner Name"],
              ["ownerEmail", "Owner Email"],
              ["contactPhone", "Phone Number"],
              ["address", "Restaurant Address"],
              ["city", "City"],
              ["state", "State"],
              ["pincode", "Pincode"]
            ].map(([key, label]) => (
              <input
                key={key}
                className="rounded-lg border border-white/15 bg-black/20 px-3 py-2"
                placeholder={label}
                value={restaurantForm[key] || ""}
                onChange={(e) => setRestaurantForm((prev) => ({ ...prev, [key]: e.target.value }))}
              />
            ))}
          </div>
        )}
        {onboardingStep === 2 && (
          <div className="mt-3 grid gap-2 md:grid-cols-2">
            {[
              ["cuisines", "Cuisine Types (comma separated)"],
              ["gstNumber", "GST Number"],
              ["fssaiNumber", "FSSAI Number"],
              ["openingTime", "Opening Time (e.g. 09:00)"],
              ["closingTime", "Closing Time (e.g. 23:00)"],
              ["deliveryRadiusKm", "Delivery Radius (km)"],
              ["averagePreparationTime", "Average Preparation Time (min)"],
              ["avgDeliveryTime", "Average Delivery Time (min)"],
              ["minOrder", "Minimum Order"]
            ].map(([key, label]) => (
              <input
                key={key}
                className="rounded-lg border border-white/15 bg-black/20 px-3 py-2"
                placeholder={label}
                type={["deliveryRadiusKm", "averagePreparationTime", "avgDeliveryTime", "minOrder"].includes(key) ? "number" : "text"}
                value={restaurantForm[key] || ""}
                onChange={(e) => setRestaurantForm((prev) => ({ ...prev, [key]: e.target.value }))}
              />
            ))}
          </div>
        )}
        {onboardingStep === 3 && (
          <div className="mt-3 grid gap-2">
            {[
              ["logoImage", "Restaurant Logo URL"],
              ["bannerImage", "Restaurant Banner URL"],
              ["foodImages", "Food Images URLs (comma separated)"],
              ["image", "Primary Display Image URL"],
              ["description", "Description"]
            ].map(([key, label]) => (
              <input
                key={key}
                className="rounded-lg border border-white/15 bg-black/20 px-3 py-2"
                placeholder={label}
                value={restaurantForm[key] || ""}
                onChange={(e) => setRestaurantForm((prev) => ({ ...prev, [key]: e.target.value }))}
              />
            ))}
          </div>
        )}
        {onboardingStep === 4 && (
          <div className="mt-3 grid gap-2">
            <p className="text-sm text-slate-300">
              Add first menu item below in "Add Menu Item" section. You can add multiple items after creating restaurant.
            </p>
            <input
              className="w-full rounded-lg border border-white/15 bg-black/20 px-3 py-2"
              placeholder="Optional onboarding offers: Weekend Blast:20, Flat Saver:100"
              value={restaurantForm.offers}
              onChange={(e) => setRestaurantForm((prev) => ({ ...prev, offers: e.target.value }))}
            />
          </div>
        )}
        <button
          onClick={saveRestaurantProfile}
          disabled={savingRestaurant}
          className="mt-3 rounded-lg bg-gokart-orange px-4 py-2 text-white disabled:opacity-60"
        >
          {savingRestaurant ? "Saving..." : dashboard?.needsOnboarding ? "Create Restaurant" : "Update Details"}
        </button>
          </>
        )}
      </div>

      {dashboard?.restaurant && (
        <>
          <div className="rounded-xl border border-white/10 bg-slate-900 p-4 text-sm">
            <p>
              Restaurant Portal ID:{" "}
              <span className="font-semibold text-gokart-orange">
                {dashboard.restaurant.portalLoginId || "Not generated yet"}
              </span>
            </p>
          </div>
          <div className="grid gap-3 md:grid-cols-4">
            <div className="rounded-xl border border-white/10 bg-slate-900 p-4">Menu Items: {dashboard.metrics.menuCount}</div>
            <div className="rounded-xl border border-white/10 bg-slate-900 p-4">Active Orders: {dashboard.metrics.activeOrders}</div>
            <div className="rounded-xl border border-white/10 bg-slate-900 p-4">Pending Orders: {dashboard.metrics.pendingOrders || 0}</div>
            <div className="rounded-xl border border-white/10 bg-slate-900 p-4">Active Customers: {dashboard.metrics.activeCustomers || 0}</div>
            <div className="rounded-xl border border-white/10 bg-slate-900 p-4">Today Orders: {dashboard.metrics.todayOrders}</div>
            <div className="rounded-xl border border-white/10 bg-slate-900 p-4">
              Total Sales: {formatCurrency(dashboard.metrics.totalSales || 0)}
            </div>
            <div className="rounded-xl border border-white/10 bg-slate-900 p-4">
              Revenue: {formatCurrency(dashboard.metrics.totalRevenue || 0)}
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-slate-900 p-4">
            <h2 className="text-xl font-semibold">Daily Performance (Orders & Revenue)</h2>
            <div className="mt-4 flex items-end gap-2 overflow-x-auto pb-2">
              {dailyPerformance.map((point) => (
                <div key={point.date} className="min-w-[42px] text-center">
                  <div
                    className="mx-auto w-7 rounded-t bg-gokart-orange"
                    style={{ height: `${Math.max(6, Math.round((Number(point.revenue || 0) / maxChartRevenue) * 100))}px` }}
                    title={`${point.date} | Revenue ${formatCurrency(point.revenue || 0)}`}
                  />
                  <p className="mt-1 text-[10px] text-slate-400">{String(point.date || "").slice(5)}</p>
                  <p className="text-[10px] text-slate-500">{point.orders || 0} o</p>
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-slate-900 p-4">
              <h3 className="font-semibold">Revenue by Month</h3>
              <div className="mt-2 space-y-1 text-sm text-slate-300">
                {(dashboard.charts?.revenueByMonth || []).map((entry) => (
                  <p key={entry.month}>
                    {entry.month}: {formatCurrency(entry.revenue || 0)}
                  </p>
                ))}
              </div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-slate-900 p-4">
              <h3 className="font-semibold">Weekly Sales</h3>
              <div className="mt-2 space-y-1 text-sm text-slate-300">
                {(dashboard.charts?.weeklySales || []).map((entry) => (
                  <p key={entry.date}>
                    {entry.date.slice(5)}: {formatCurrency(entry.revenue || 0)} ({entry.orders || 0} orders)
                  </p>
                ))}
              </div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-slate-900 p-4">
              <h3 className="font-semibold">Most Ordered Foods</h3>
              <div className="mt-2 space-y-1 text-sm text-slate-300">
                {(dashboard.charts?.mostOrderedFoods || []).map((entry) => (
                  <p key={entry.name}>
                    {entry.name}: {entry.quantity}
                  </p>
                ))}
              </div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-slate-900 p-4">
              <h3 className="font-semibold">Category Distribution</h3>
              <div className="mt-2 space-y-1 text-sm text-slate-300">
                {(dashboard.charts?.categoryDistribution || []).map((entry) => (
                  <p key={entry.category}>
                    {entry.category}: {entry.count}
                  </p>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-slate-900 p-4">
            <h2 className="text-xl font-semibold">Publish Offer</h2>
            <div className="mt-3 grid gap-2 md:grid-cols-3">
              <input
                className="rounded-lg border border-white/15 bg-black/20 px-3 py-2"
                placeholder="Offer Title"
                value={offerForm.title}
                onChange={(e) => setOfferForm((prev) => ({ ...prev, title: e.target.value }))}
              />
              <input
                className="rounded-lg border border-white/15 bg-black/20 px-3 py-2"
                placeholder="Coupon Code (optional)"
                value={offerForm.code}
                onChange={(e) => setOfferForm((prev) => ({ ...prev, code: e.target.value.toUpperCase() }))}
              />
              <select
                className="rounded-lg border border-white/15 bg-black/20 px-3 py-2"
                value={offerForm.campaignType}
                onChange={(e) => setOfferForm((prev) => ({ ...prev, campaignType: e.target.value }))}
              >
                <option value="regular">Regular</option>
                <option value="flash">Flash Sale</option>
                <option value="festival">Festival Offer</option>
              </select>
              <select
                className="rounded-lg border border-white/15 bg-black/20 px-3 py-2"
                value={offerForm.discountType}
                onChange={(e) => setOfferForm((prev) => ({ ...prev, discountType: e.target.value }))}
              >
                <option value="percent">Percent</option>
                <option value="flat">Flat</option>
                <option value="delivery">Free Delivery</option>
              </select>
              <input
                className="rounded-lg border border-white/15 bg-black/20 px-3 py-2"
                type="number"
                placeholder="Discount Value"
                value={offerForm.discountValue}
                onChange={(e) => setOfferForm((prev) => ({ ...prev, discountValue: e.target.value }))}
              />
              <input
                className="rounded-lg border border-white/15 bg-black/20 px-3 py-2"
                type="number"
                placeholder="Min Order"
                value={offerForm.minOrder}
                onChange={(e) => setOfferForm((prev) => ({ ...prev, minOrder: e.target.value }))}
              />
              <input
                className="rounded-lg border border-white/15 bg-black/20 px-3 py-2"
                type="date"
                title="Offer starts on this date"
                value={offerForm.startsAt}
                onChange={(e) => setOfferForm((prev) => ({ ...prev, startsAt: e.target.value }))}
              />
              <input
                className="rounded-lg border border-white/15 bg-black/20 px-3 py-2"
                type="date"
                title="Offer remains active through this date"
                value={offerForm.endsAt}
                onChange={(e) => setOfferForm((prev) => ({ ...prev, endsAt: e.target.value }))}
              />
              <input
                className="rounded-lg border border-white/15 bg-black/20 px-3 py-2 md:col-span-3"
                placeholder="Offer Description"
                value={offerForm.description}
                onChange={(e) => setOfferForm((prev) => ({ ...prev, description: e.target.value }))}
              />
            </div>
            <button
              onClick={addOffer}
              disabled={savingOffer}
              className="mt-3 rounded-lg bg-gokart-green px-4 py-2 font-semibold text-black disabled:opacity-60"
            >
              {savingOffer ? "Publishing..." : "Publish Offer"}
            </button>
            {dashboard.restaurant?.offers?.length ? (
              <div className="mt-3 space-y-1 text-sm text-slate-300">
                {dashboard.restaurant.offers.map((offer) => (
                  <div key={offer._id || `${offer.title}-${offer.code || "nocode"}`} className="flex items-center justify-between gap-2">
                    <p>
                      {offer.title} [{offer.campaignType || "regular"}] {offer.code ? `(${offer.code})` : ""} -{" "}
                      {offer.discountType === "percent"
                        ? `${offer.discountValue}% off`
                        : offer.discountType === "flat"
                        ? `${formatCurrency(offer.discountValue)} off`
                        : "Free delivery"}
                    </p>
                    {offer._id && (
                      <button
                        onClick={() => deleteOffer(offer._id)}
                        className="rounded border border-red-400/40 px-2 py-1 text-xs text-red-300"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                ))}
              </div>
            ) : null}
          </div>

          <div className="rounded-2xl border border-white/10 bg-slate-900 p-4">
            <h2 className="text-xl font-semibold">Add Menu Item</h2>
            <div className="mt-3 grid gap-2 md:grid-cols-2">
              {[
                ["name", "Food Name"],
                ["description", "Description"],
                ["image", "Food Image URL"],
                ["category", "Category"],
                ["price", "Price"],
                ["discountPrice", "Discount Price"],
                ["cuisine", "Cuisine"],
                ["ingredients", "Ingredients (comma separated)"],
                ["calories", "Calories"],
                ["stockQuantity", "Stock Quantity"],
                ["lowStockThreshold", "Low Stock Threshold"],
                ["tasteTags", "Taste Tags (comma separated)"],
                ["moodTags", "Mood Tags (comma separated)"]
              ].map(([key, label]) => (
                <input
                  key={key}
                  className="rounded-lg border border-white/15 bg-black/20 px-3 py-2"
                  type={["price", "discountPrice", "calories", "stockQuantity", "lowStockThreshold"].includes(key) ? "number" : "text"}
                  placeholder={label}
                  value={menuItem[key]}
                  onChange={(e) => setMenuItem((prev) => ({ ...prev, [key]: e.target.value }))}
                />
              ))}
              <label className="flex items-center gap-2 rounded-lg border border-white/15 bg-black/20 px-3 py-2">
                <input
                  type="checkbox"
                  checked={Boolean(menuItem.isVeg)}
                  onChange={(e) => setMenuItem((prev) => ({ ...prev, isVeg: e.target.checked }))}
                />
                Veg Item
              </label>
              <label className="flex items-center gap-2 rounded-lg border border-white/15 bg-black/20 px-3 py-2">
                <input
                  type="checkbox"
                  checked={Boolean(menuItem.isAvailable)}
                  onChange={(e) => setMenuItem((prev) => ({ ...prev, isAvailable: e.target.checked }))}
                />
                Available
              </label>
            </div>
            <button
              onClick={addItem}
              disabled={savingItem}
              className="mt-3 rounded-lg bg-gokart-orange px-4 py-2 text-white disabled:opacity-60"
            >
              {savingItem ? "Adding..." : "Add Menu Item"}
            </button>
          </div>

          <div className="rounded-2xl border border-white/10 bg-slate-900 p-4">
            <h2 className="text-xl font-semibold">Menu Management</h2>
            <div className="mt-3 space-y-2">
              {menuItems.length ? (
                menuItems.map((item) => (
                  <div key={item._id} className="rounded-lg border border-white/10 bg-black/20 p-3">
                    <div className="flex items-center justify-between">
                      <p className="font-medium">
                        {item.name} - {formatCurrency(item.price)}
                        {!item.isAvailable ? " (Unavailable)" : ""}
                      </p>
                      <div className="flex gap-2 text-xs">
                        <button
                          onClick={() => quickEditPrice(item._id, item.price)}
                          className="rounded border border-white/20 px-2 py-1"
                        >
                          Edit Price
                        </button>
                        <button
                          onClick={() => toggleMenuItem(item._id)}
                          className="rounded border border-white/20 px-2 py-1"
                        >
                          Toggle Availability
                        </button>
                        <button
                          onClick={() => removeMenuItem(item._id)}
                          className="rounded border border-red-400/40 px-2 py-1 text-red-300"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-400">No menu items added yet.</p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            {orders.map((order) => (
              <div key={order._id} className="rounded-xl border border-white/10 bg-slate-900 p-3">
                <div className="flex items-center justify-between">
                  <p className="font-semibold">
                    {order.user?.name} - {formatCurrency(order.total)}
                  </p>
                  <span className="text-sm text-gokart-orange">{order.status}</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {["Accepted", "Preparing", "Ready", "Out for Delivery", "Delivered", "Rejected"].map((status) => (
                    <button
                      key={status}
                      onClick={() => updateStatus(order._id, status)}
                      disabled={updatingOrderId === order._id}
                      className="rounded border border-white/20 px-2 py-1 text-xs disabled:opacity-60"
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>
            ))}
            {orders.length === 0 && <p className="text-sm text-slate-400">No orders found.</p>}
          </div>

          <div className="rounded-2xl border border-white/10 bg-slate-900 p-4">
            <h2 className="text-xl font-semibold">Customer Feedback</h2>
            <div className="mt-3 space-y-2">
              {feedbacks.length ? (
                feedbacks.map((feedback) => (
                  <div key={feedback._id} className="rounded-lg border border-white/10 bg-black/20 p-3 text-sm">
                    <p className="font-medium">
                      {feedback.user?.name || "Customer"} - Order {feedback.order?._id?.slice(-6) || "N/A"}
                    </p>
                    <p className="mt-1 text-slate-300">
                      Food: {feedback.ratings?.foodQuality}/5 | Packaging: {feedback.ratings?.packaging}/5 | Delivery:{" "}
                      {feedback.ratings?.deliveryExperience}/5 | Value: {feedback.ratings?.valueForMoney}/5
                    </p>
                    {feedback.comment ? <p className="mt-1 text-slate-400">Comment: {feedback.comment}</p> : null}
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-400">No feedback received yet.</p>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-slate-900 p-4">
            <h2 className="text-xl font-semibold">Reviews & Replies</h2>
            {ratingAnalytics && (
              <p className="mt-1 text-sm text-slate-300">
                Avg Rating: {ratingAnalytics.averageRating}/5 ({ratingAnalytics.totalReviews} reviews)
              </p>
            )}
            <div className="mt-3 space-y-2">
              {reviews.length ? (
                reviews.map((review) => (
                  <div key={review._id} className="rounded-lg border border-white/10 bg-black/20 p-3 text-sm">
                    <p className="font-medium">
                      {review.user?.name || "Customer"} - {review.rating}/5
                    </p>
                    <p className="mt-1 text-slate-300">{review.comment || "No comment"}</p>
                    {review.reply?.text ? (
                      <p className="mt-2 text-xs text-gokart-green">Your reply: {review.reply.text}</p>
                    ) : (
                      <div className="mt-2 flex gap-2">
                        <input
                          className="w-full rounded border border-white/15 bg-black/20 px-2 py-1"
                          placeholder="Reply to this review"
                          value={replyDrafts[review._id] || ""}
                          onChange={(e) =>
                            setReplyDrafts((prev) => ({ ...prev, [review._id]: e.target.value }))
                          }
                        />
                        <button
                          onClick={() => submitReviewReply(review._id)}
                          disabled={savingReplyId === review._id}
                          className="rounded border border-white/20 px-2 py-1"
                        >
                          {savingReplyId === review._id ? "Posting..." : "Reply"}
                        </button>
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-400">No reviews yet.</p>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-slate-900 p-4">
            <h2 className="text-xl font-semibold">Notifications</h2>
            <div className="mt-3 space-y-2">
              {notifications.length ? (
                notifications.map((notification) => (
                  <div
                    key={notification._id}
                    className={`rounded-lg border p-3 text-sm ${
                      notification.read ? "border-white/10 bg-black/20" : "border-gokart-orange/40 bg-gokart-orange/10"
                    }`}
                  >
                    <p className="font-medium">{notification.title}</p>
                    <p className="text-slate-300">{notification.message}</p>
                    {!notification.read && (
                      <button
                        onClick={() => markNotificationAsRead(notification._id)}
                        className="mt-2 rounded border border-white/20 px-2 py-1 text-xs"
                      >
                        Mark as Read
                      </button>
                    )}
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-400">No notifications yet.</p>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default RestaurantDashboardPage;
