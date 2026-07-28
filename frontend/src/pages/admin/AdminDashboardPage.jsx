import { useEffect, useState } from "react";
import client from "../../api/client";
import Loader from "../../components/common/Loader";
import { formatCurrency } from "../../utils/format";

const AdminDashboardPage = () => {
  const [data, setData] = useState(null);
  const [feedbacks, setFeedbacks] = useState([]);
  const [credentials, setCredentials] = useState([]);
  const [generatingCredentials, setGeneratingCredentials] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const [dashboardRes, feedbackRes] = await Promise.all([
          client.get("/admin/dashboard"),
          client.get("/admin/feedback")
        ]);
        setData(dashboardRes.data);
        setFeedbacks(Array.isArray(feedbackRes.data.feedbacks) ? feedbackRes.data.feedbacks : []);
      } catch (err) {
        setError(err.response?.data?.message || "Could not load admin dashboard");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) return <Loader text="Loading admin dashboard..." />;

  if (error) {
    return <p className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">{error}</p>;
  }

  if (!data) return null;

  const generateCredentials = async () => {
    setGeneratingCredentials(true);
    try {
      const { data: response } = await client.post("/admin/restaurants/generate-portal-credentials", {
        reset: true
      });
      setCredentials(Array.isArray(response.credentials) ? response.credentials : []);
    } catch (err) {
      setError(err.response?.data?.message || "Could not generate credentials");
    } finally {
      setGeneratingCredentials(false);
    }
  };

  const cards = [
    ["Total Users", data.metrics.totalUsers],
    ["Total Orders", data.metrics.totalOrders],
    ["Revenue", formatCurrency(data.metrics.totalRevenue)],
    ["Active Users", data.metrics.activeUsers]
  ];

  const dailyOrders = [...(data.charts?.dailyOrders || [])]
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .slice(-10);

  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-bold">Admin Dashboard</h1>
      <div className="grid gap-3 md:grid-cols-4">
        {cards.map((c) => (
          <div key={c[0]} className="rounded-xl border border-white/10 bg-slate-900 p-4">
            <p className="text-sm text-slate-400">{c[0]}</p>
            <p className="mt-1 text-2xl font-bold">{c[1]}</p>
          </div>
        ))}
      </div>
      <div className="rounded-2xl border border-white/10 bg-slate-900 p-4">
        <h2 className="text-lg font-semibold">Daily Orders Analytics</h2>
        <div className="mt-4 flex items-end gap-2">
          {dailyOrders.map((point) => (
            <div key={point.date} className="flex flex-col items-center">
              <div className="w-8 rounded-t bg-gokart-orange" style={{ height: `${point.count * 8}px` }} />
              <p className="mt-1 text-[10px] text-slate-400">{point.date.slice(5)}</p>
            </div>
          ))}
        </div>
      </div>
      <div className="rounded-2xl border border-white/10 bg-slate-900 p-4">
        <h2 className="text-lg font-semibold">Customer Feedback</h2>
        <div className="mt-3 space-y-2">
          {feedbacks.length ? (
            feedbacks.map((feedback) => (
              <div key={feedback._id} className="rounded-lg border border-white/10 bg-black/20 p-3 text-sm">
                <p className="font-medium">
                  {feedback.user?.name || "Customer"} - {feedback.restaurant?.name || "Restaurant"}
                </p>
                <p className="mt-1 text-slate-300">
                  Food: {feedback.ratings?.foodQuality}/5 | Packaging: {feedback.ratings?.packaging}/5 | Delivery:{" "}
                  {feedback.ratings?.deliveryExperience}/5 | Value: {feedback.ratings?.valueForMoney}/5
                </p>
                {feedback.comment ? <p className="mt-1 text-slate-400">Comment: {feedback.comment}</p> : null}
              </div>
            ))
          ) : (
            <p className="text-sm text-slate-400">No feedback available yet.</p>
          )}
        </div>
      </div>
      <div className="rounded-2xl border border-white/10 bg-slate-900 p-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Restaurant Portal Credentials</h2>
          <button
            onClick={generateCredentials}
            disabled={generatingCredentials}
            className="rounded-lg bg-gokart-orange px-3 py-2 text-sm text-white disabled:opacity-60"
          >
            {generatingCredentials ? "Generating..." : "Generate / Reset Credentials"}
          </button>
        </div>
        {credentials.length ? (
          <div className="mt-3 space-y-2 text-sm">
            {credentials.map((entry) => (
              <div key={entry.restaurantId} className="rounded-lg border border-white/10 bg-black/20 p-3">
                <p className="font-medium">{entry.restaurantName}</p>
                <p className="text-slate-300">Owner: {entry.ownerEmail || "N/A"}</p>
                <p className="text-slate-300">Restaurant ID: {entry.portalLoginId}</p>
                <p className="text-slate-300">
                  Password: {entry.password || "Not returned (already existed without reset)"}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-sm text-slate-400">
            Generate once to create unique ID/password for each existing restaurant.
          </p>
        )}
      </div>
    </div>
  );
};

export default AdminDashboardPage;
