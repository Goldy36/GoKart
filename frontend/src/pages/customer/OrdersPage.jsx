import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import client from "../../api/client";
import Loader from "../../components/common/Loader";
import { formatCurrency, formatDateTime } from "../../utils/format";

const defaultFeedbackForm = {
  ratings: {
    foodQuality: 5,
    packaging: 5,
    deliveryExperience: 5,
    valueForMoney: 5
  },
  comment: ""
};

const OrdersPage = () => {
  const [orders, setOrders] = useState([]);
  const [feedbackByOrderId, setFeedbackByOrderId] = useState({});
  const [feedbackForms, setFeedbackForms] = useState({});
  const [openFeedbackOrderId, setOpenFeedbackOrderId] = useState("");
  const [submittingOrderId, setSubmittingOrderId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchOrders = async () => {
      setLoading(true);
      setError("");
      try {
        const [ordersRes, feedbackRes] = await Promise.all([client.get("/user/orders"), client.get("/user/feedback")]);
        const loadedOrders = Array.isArray(ordersRes.data.orders) ? ordersRes.data.orders : [];
        const loadedFeedbacks = Array.isArray(feedbackRes.data.feedbacks) ? feedbackRes.data.feedbacks : [];

        const feedbackMap = {};
        const formsMap = {};
        loadedFeedbacks.forEach((feedback) => {
          const orderId = feedback?.order?._id;
          if (!orderId) return;
          feedbackMap[orderId] = feedback;
          formsMap[orderId] = {
            ratings: {
              foodQuality: Number(feedback.ratings?.foodQuality ?? 5),
              packaging: Number(feedback.ratings?.packaging ?? 5),
              deliveryExperience: Number(feedback.ratings?.deliveryExperience ?? 5),
              valueForMoney: Number(feedback.ratings?.valueForMoney ?? 5)
            },
            comment: feedback.comment || ""
          };
        });

        setOrders(loadedOrders);
        setFeedbackByOrderId(feedbackMap);
        setFeedbackForms(formsMap);
      } catch (err) {
        setError(err.response?.data?.message || "Could not load your orders");
      } finally {
        setLoading(false);
      }
    };
    fetchOrders();
  }, []);

  if (loading) return <Loader text="Fetching your orders..." />;

  const setRating = (orderId, key, value) => {
    const parsed = Number(value);
    const clamped = Number.isFinite(parsed) ? Math.max(0, Math.min(5, parsed)) : 0;
    setFeedbackForms((prev) => {
      const current = prev[orderId] || defaultFeedbackForm;
      return {
        ...prev,
        [orderId]: {
          ...current,
          ratings: {
            ...current.ratings,
            [key]: clamped
          }
        }
      };
    });
  };

  const setComment = (orderId, comment) => {
    setFeedbackForms((prev) => {
      const current = prev[orderId] || defaultFeedbackForm;
      return {
        ...prev,
        [orderId]: {
          ...current,
          comment: comment.slice(0, 500)
        }
      };
    });
  };

  const submitFeedback = async (orderId) => {
    const form = feedbackForms[orderId] || defaultFeedbackForm;
    setSubmittingOrderId(orderId);
    try {
      const payload = {
        orderId,
        ratings: {
          foodQuality: Number(form.ratings.foodQuality),
          packaging: Number(form.ratings.packaging),
          deliveryExperience: Number(form.ratings.deliveryExperience),
          valueForMoney: Number(form.ratings.valueForMoney)
        },
        comment: String(form.comment || "").trim()
      };
      const { data } = await client.post("/user/feedback", payload);
      const feedback = data.feedback;
      setFeedbackByOrderId((prev) => ({ ...prev, [orderId]: feedback }));
      setFeedbackForms((prev) => ({
        ...prev,
        [orderId]: {
          ratings: {
            foodQuality: Number(feedback.ratings?.foodQuality ?? payload.ratings.foodQuality),
            packaging: Number(feedback.ratings?.packaging ?? payload.ratings.packaging),
            deliveryExperience: Number(feedback.ratings?.deliveryExperience ?? payload.ratings.deliveryExperience),
            valueForMoney: Number(feedback.ratings?.valueForMoney ?? payload.ratings.valueForMoney)
          },
          comment: feedback.comment || payload.comment || ""
        }
      }));
      toast.success(feedbackByOrderId[orderId] ? "Feedback updated" : "Feedback submitted");
      setOpenFeedbackOrderId("");
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not submit feedback");
    } finally {
      setSubmittingOrderId("");
    }
  };

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold">Order History</h1>

      {error && (
        <p className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">{error}</p>
      )}

      {orders.length ? (
        orders.map((order) => (
          <div key={order._id} className="rounded-xl border border-white/10 bg-slate-900 p-4">
            {(() => {
              const hasFeedback = Boolean(feedbackByOrderId[order._id]);
              const form = feedbackForms[order._id] || defaultFeedbackForm;
              const showFeedbackForm = openFeedbackOrderId === order._id;
              return (
                <>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold">{order.restaurant?.name}</p>
                <p className="text-sm text-slate-400">{formatDateTime(order.createdAt)}</p>
              </div>
              <p className="rounded-full bg-gokart-orange/20 px-3 py-1 text-sm text-gokart-orange">{order.status}</p>
            </div>
            <div className="mt-2 flex items-center justify-between">
              <div>
                <p className="font-semibold text-gokart-green">{formatCurrency(order.total)}</p>
                {order.discount > 0 && (
                  <p className="text-xs text-gokart-orange">
                    Saved {formatCurrency(order.discount)}
                    {order.promoCode ? ` with ${order.promoCode}` : ""}
                  </p>
                )}
                {order.estimatedDeliveryMins && (
                  <p className="text-xs text-slate-400">ETA: {order.estimatedDeliveryMins} min</p>
                )}
                {hasFeedback && (
                  <p className="mt-1 text-xs text-gokart-green">
                    Feedback submitted: Food {feedbackByOrderId[order._id].ratings?.foodQuality}/5, Packaging{" "}
                    {feedbackByOrderId[order._id].ratings?.packaging}/5, Delivery{" "}
                    {feedbackByOrderId[order._id].ratings?.deliveryExperience}/5, Value{" "}
                    {feedbackByOrderId[order._id].ratings?.valueForMoney}/5
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Link to={`/orders/${order._id}`} className="rounded-lg border border-white/20 px-3 py-1">
                  Track
                </Link>
                <button
                  onClick={() =>
                    setOpenFeedbackOrderId((prev) => (prev === order._id ? "" : order._id))
                  }
                  className="rounded-lg border border-white/20 px-3 py-1 text-sm"
                >
                  {hasFeedback ? "Edit Feedback" : "Give Feedback"}
                </button>
              </div>
            </div>

            {showFeedbackForm && (
              <div className="mt-3 rounded-lg border border-white/10 bg-black/20 p-3">
                <p className="text-sm font-semibold">Rate From 0 to 5</p>
                <div className="mt-2 grid gap-2 md:grid-cols-2">
                  {[
                    ["foodQuality", "Food Quality"],
                    ["packaging", "Packaging"],
                    ["deliveryExperience", "Delivery Experience"],
                    ["valueForMoney", "Value For Money"]
                  ].map(([key, label]) => (
                    <label key={key} className="flex items-center justify-between gap-2 text-sm">
                      <span>{label}</span>
                      <select
                        className="rounded border border-white/15 bg-black/20 px-2 py-1"
                        value={form.ratings[key]}
                        onChange={(e) => setRating(order._id, key, e.target.value)}
                      >
                        {[0, 1, 2, 3, 4, 5].map((score) => (
                          <option key={score} value={score}>
                            {score}
                          </option>
                        ))}
                      </select>
                    </label>
                  ))}
                </div>
                <textarea
                  className="mt-3 w-full rounded-lg border border-white/15 bg-black/20 px-3 py-2 text-sm"
                  rows={3}
                  placeholder="Optional comment"
                  value={form.comment}
                  onChange={(e) => setComment(order._id, e.target.value)}
                />
                <button
                  onClick={() => submitFeedback(order._id)}
                  disabled={submittingOrderId === order._id}
                  className="mt-3 rounded-lg bg-gokart-orange px-3 py-2 text-sm text-white disabled:opacity-60"
                >
                  {submittingOrderId === order._id ? "Submitting..." : hasFeedback ? "Update Feedback" : "Submit Feedback"}
                </button>
              </div>
            )}
                </>
              );
            })()}
          </div>
        ))
      ) : (
        <div className="rounded-xl border border-dashed border-white/20 p-6 text-center text-slate-300">No orders yet.</div>
      )}
    </div>
  );
};

export default OrdersPage;
