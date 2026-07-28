import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import client from "../../api/client";
import { useAuth } from "../../context/AuthContext";

const RestaurantLoginPage = () => {
  const navigate = useNavigate();
  const { user, loading: authLoading, login } = useAuth();
  const [form, setForm] = useState({ restaurantLoginId: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (authLoading) return;
    if (user?.role === "restaurantOwner" || user?.role === "restaurant") {
      navigate("/restaurant/dashboard", { replace: true });
    }
  }, [authLoading, navigate, user?.role]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.restaurantLoginId.trim() || !form.password) {
      toast.error("Restaurant ID and password are required");
      return;
    }

    setLoading(true);
    try {
      const { data } = await client.post("/auth/restaurant-login", {
        restaurantLoginId: form.restaurantLoginId.trim().toUpperCase(),
        password: form.password
      });
      login(data);
      toast.success(`Welcome ${data.restaurant?.name || "Restaurant Owner"}`);
      navigate("/restaurant/dashboard", { replace: true });
    } catch (err) {
      const message = err.response?.data?.message || "Restaurant portal login failed";
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-180px)] max-w-7xl items-center justify-center px-2">
      <div className="relative w-full max-w-md overflow-hidden rounded-[28px] border border-white/10 bg-[#0c1024] p-8 shadow-2xl shadow-black/40">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(255,120,40,0.18),transparent_34%),radial-gradient(circle_at_bottom_right,rgba(34,197,94,0.12),transparent_30%)]" />
        <div className="relative">
          <p className="text-sm uppercase tracking-[0.3em] text-gokart-orange">GoKart Restaurant Portal</p>
          <h1 className="mt-2 text-3xl font-black leading-tight">Restaurant Login</h1>
          <p className="mt-3 text-sm leading-6 text-slate-300">
            Sign in with the restaurant ID and password for the specific restaurant owner dashboard.
          </p>

          {error && (
            <p className="mt-4 rounded-2xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-200">
              {error}
            </p>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <input
              type="text"
              className="w-full rounded-2xl border border-white/10 bg-black/25 px-4 py-3 uppercase outline-none transition focus:border-gokart-orange"
              placeholder="Restaurant ID"
              value={form.restaurantLoginId}
              onChange={(e) => setForm((prev) => ({ ...prev, restaurantLoginId: e.target.value.toUpperCase() }))}
            />
            <input
              type="password"
              className="w-full rounded-2xl border border-white/10 bg-black/25 px-4 py-3 outline-none transition focus:border-gokart-orange"
              placeholder="Password"
              value={form.password}
              onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-2xl bg-gokart-orange py-3 font-semibold text-white shadow-lg shadow-orange-500/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Opening Portal..." : "Login"}
            </button>
          </form>

          <div className="mt-5 rounded-2xl border border-white/10 bg-black/20 p-4 text-xs leading-5 text-slate-400">
            After login you will see sales graphs, today&apos;s orders, offers, menu add/edit controls, and order
            management for that restaurant only.
          </div>
        </div>
      </div>
    </div>
  );
};

export default RestaurantLoginPage;
