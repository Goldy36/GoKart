import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import client from "../../api/client";
import { useAuth } from "../../context/AuthContext";

const RegisterPage = () => {
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    role: "user"
  });
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const onSubmit = async (e) => {
    e.preventDefault();

    if (!form.name.trim()) {
      toast.error("Name is required");
      return;
    }

    if (!form.email.trim()) {
      toast.error("Email is required");
      return;
    }

    if (form.password.length < 6) {
      toast.error("Password should be at least 6 characters");
      return;
    }

    setLoading(true);
    try {
      const { data } = await client.post("/auth/register", {
        ...form,
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim()
      });
      login(data);
      toast.success("Account created");
      if (data?.user?.role === "restaurantOwner" || data?.user?.role === "restaurant") {
        navigate("/restaurant/dashboard");
      } else if (data?.user?.role === "delivery") {
        navigate("/delivery/dashboard");
      } else {
        navigate("/");
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md rounded-2xl border border-white/10 bg-slate-900 p-6">
      <h2 className="text-2xl font-bold">Create GoKart Account</h2>
      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        <input
          className="w-full rounded-lg border border-white/15 bg-black/20 px-3 py-2"
          placeholder="Name"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
        />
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
        <input
          className="w-full rounded-lg border border-white/15 bg-black/20 px-3 py-2"
          placeholder="Phone"
          value={form.phone}
          onChange={(e) => setForm({ ...form, phone: e.target.value })}
        />
        <select
          className="w-full rounded-lg border border-white/15 bg-black/20 px-3 py-2"
          value={form.role}
          onChange={(e) => setForm({ ...form, role: e.target.value })}
        >
          <option value="user">Customer</option>
          <option value="restaurantOwner">Restaurant Owner</option>
          <option value="delivery">Delivery Partner</option>
        </select>
        <button className="w-full rounded-lg bg-gokart-orange py-2 text-white" disabled={loading}>
          {loading ? "Creating..." : "Create Account"}
        </button>
      </form>
      <p className="mt-4 text-sm text-slate-300">
        Already have an account?{" "}
        <Link to="/login" className="text-gokart-orange">
          Login
        </Link>
      </p>
    </div>
  );
};

export default RegisterPage;
