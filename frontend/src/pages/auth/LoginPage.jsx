import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import client from "../../api/client";
import { useAuth } from "../../context/AuthContext";

const LoginPage = () => {
  const [form, setForm] = useState({ email: "", password: "" });
  const [restaurantForm, setRestaurantForm] = useState({ restaurantLoginId: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [restaurantLoading, setRestaurantLoading] = useState(false);
  const [selectedRole, setSelectedRole] = useState("user");
  const { user, loading: authLoading, login } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (authLoading || !user) return;
    if (user.role === "restaurant" || user.role === "restaurantOwner") {
      navigate("/restaurant/dashboard", { replace: true });
    } else if (user.role === "delivery") {
      navigate("/delivery/dashboard", { replace: true });
    } else if (user.role === "admin") {
      navigate("/admin/dashboard", { replace: true });
    } else {
      navigate("/home", { replace: true });
    }
  }, [authLoading, navigate, user]);

  const onSubmit = async (e) => {
    e.preventDefault();

    if (selectedRole === "restaurantOwner") {
      toast.error("Please use the Restaurant Portal form below for restaurant owner login");
      return;
    }

    if (!form.email.trim() || !form.password) {
      toast.error("Email and password are required");
      return;
    }

    setLoading(true);
    try {
      const { data } = await client.post("/auth/login", {
        email: form.email.trim(),
        password: form.password,
        role: selectedRole
      });
      if (data.user?.role !== selectedRole) {
        const expectedLabel = selectedRole === "delivery" ? "Delivery Partner" : "User";
        toast.error(`This account is not registered as a ${expectedLabel}`);
        return;
      }
      login(data);
      toast.success("Welcome back to GoKart");
      const role = data.user.role;
      if (role === "admin") navigate("/admin/dashboard");
      else if (role === "restaurant" || role === "restaurantOwner") navigate("/restaurant/dashboard");
      else if (role === "delivery") navigate("/delivery/dashboard");
      else navigate("/home");
    } catch (err) {
      toast.error(err.response?.data?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  const onRestaurantPortalSubmit = async (e) => {
    e.preventDefault();
    if (!restaurantForm.restaurantLoginId.trim() || !restaurantForm.password) {
      toast.error("Restaurant ID and password are required");
      return;
    }

    setRestaurantLoading(true);
    try {
      const { data } = await client.post("/auth/restaurant-login", {
        restaurantLoginId: restaurantForm.restaurantLoginId.trim().toUpperCase(),
        password: restaurantForm.password
      });
      login(data);
      toast.success(`Welcome ${data.restaurant?.name || "Restaurant Owner"}`);
      navigate("/restaurant/dashboard");
    } catch (err) {
      toast.error(err.response?.data?.message || "Restaurant portal login failed");
    } finally {
      setRestaurantLoading(false);
    }
  };



  return (
    <div className="mx-auto max-w-md rounded-2xl border border-white/10 bg-slate-900 p-6">
      <h2 className="text-2xl font-bold">Login to GoKart</h2>
      <p className="mt-1 text-sm text-slate-400">Food that matches your mood.</p>

      {/* Role selector */}
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          onClick={() => setSelectedRole("user")}
          className={`px-3 py-1 rounded-lg ${selectedRole === "user" ? "bg-gokart-orange text-black" : "border border-white/10 text-white"}`}
        >
          User
        </button>
        <button
          onClick={() => setSelectedRole("restaurantOwner")}
          className={`px-3 py-1 rounded-lg ${selectedRole === "restaurantOwner" ? "bg-gokart-orange text-black" : "border border-white/10 text-white"}`}
        >
          Restaurant
        </button>
        <button
          onClick={() => setSelectedRole("delivery")}
          className={`px-3 py-1 rounded-lg ${selectedRole === "delivery" ? "bg-gokart-orange text-black" : "border border-white/10 text-white"}`}
        >
          Delivery Partner
        </button>
        <button onClick={() => setSelectedRole("admin")}
          className={`px-3 py-1 rounded-lg ${selectedRole === "admin" ? "bg-gokart-orange text-black" : "bg-white/10 text-white"}`}>
          Admin
        </button>
      </div>

      {/* User / Delivery login (email) */}
      {selectedRole !== "restaurantOwner" && (
        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <input
            type="email"
            className="w-full rounded-lg border border-white/15 bg-black/20 px-3 py-2"
            placeholder="Email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
          <input
            type="password"
            className="w-full rounded-lg border border-white/15 bg-black/20 px-3 py-2"
            placeholder="Password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
          <button className="w-full rounded-lg bg-gokart-orange py-2 text-white" disabled={loading}>
            {loading ? "Logging in..." : `Login as ${selectedRole === "delivery" ? "Delivery" : selectedRole === "admin" ? "Admin" : "Customer"}`}
          </button>
        </form>
      )}

      {/* Restaurant portal form */}
      {selectedRole === "restaurantOwner" && (
        <div className="mt-6 border-t border-white/10 pt-4">
          <h3 className="text-base font-semibold">Restaurant Portal Access</h3>
          <form onSubmit={onRestaurantPortalSubmit} className="mt-3 space-y-3">
            <input
              type="text"
              className="w-full rounded-lg border border-white/15 bg-black/20 px-3 py-2 uppercase"
              placeholder="Restaurant ID (e.g. SPICE1A2B)"
              value={restaurantForm.restaurantLoginId}
              onChange={(e) =>
                setRestaurantForm((prev) => ({ ...prev, restaurantLoginId: e.target.value.toUpperCase() }))
              }
            />
            <input
              type="password"
              className="w-full rounded-lg border border-white/15 bg-black/20 px-3 py-2"
              placeholder="Restaurant Password"
              value={restaurantForm.password}
              onChange={(e) => setRestaurantForm((prev) => ({ ...prev, password: e.target.value }))}
            />
            <button
              className="w-full rounded-lg border border-gokart-green/50 bg-gokart-green/20 py-2 text-gokart-green"
              disabled={restaurantLoading}
            >
              {restaurantLoading ? "Opening Portal..." : "Open Restaurant Portal"}
            </button>
          </form>
          <p className="mt-3 text-sm text-slate-400">Contact your administrator for password recovery.</p>
        </div>
      )}

      <p className="mt-4 text-sm text-slate-300">
        New here? {" "}
        <Link to="/register" className="text-gokart-orange">
          Create account
        </Link>
      </p>
    </div>
  );
};

export default LoginPage;
