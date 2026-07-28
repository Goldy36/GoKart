import { useEffect, useState } from "react";
import client from "../../api/client";
import toast from "react-hot-toast";
import Loader from "../../components/common/Loader";
import { formatCurrency } from "../../utils/format";

const DeliveryDashboardPage = () => {
  const [orders, setOrders] = useState([]);
  const [available, setAvailable] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pendingOrderId, setPendingOrderId] = useState("");

  const load = async () => {
    setError("");
    try {
      const { data } = await client.get("/delivery/dashboard");
      setOrders(data.assignedOrders || []);
      setAvailable(data.availableOrders || []);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load delivery dashboard");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const updateStatus = async (orderId, status) => {
    setPendingOrderId(orderId);
    try {
      await client.patch(`/delivery/orders/${orderId}/status`, { status });
      toast.success(`Order marked ${status}`);
      await load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not update delivery status");
    } finally {
      setPendingOrderId("");
    }
  };

  const acceptOrder = async (orderId) => {
    setPendingOrderId(orderId);
    try {
      await client.patch(`/delivery/orders/${orderId}/accept`);
      toast.success("Order assigned to you");
      await load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not accept order");
    } finally {
      setPendingOrderId("");
    }
  };

  if (loading) return <Loader text="Loading delivery dashboard..." />;

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold">Delivery Partner Dashboard</h1>

      {error && (
        <p className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">{error}</p>
      )}

      <div className="rounded-xl border border-white/10 bg-slate-900 p-4">
        <h2 className="font-semibold">Available Orders</h2>
        <div className="mt-3 space-y-2">
          {available.map((order) => (
            <div key={order._id} className="flex items-center justify-between rounded-lg border border-white/10 p-2">
              <p className="text-sm">
                {order.restaurant?.name} • {formatCurrency(order.total)}
              </p>
              <button
                onClick={() => acceptOrder(order._id)}
                disabled={pendingOrderId === order._id}
                className="rounded bg-gokart-orange px-3 py-1 text-xs disabled:opacity-60"
              >
                {pendingOrderId === order._id ? "Accepting..." : "Accept"}
              </button>
            </div>
          ))}
          {!available.length && <p className="text-sm text-slate-400">No open orders right now.</p>}
        </div>
      </div>

      {orders.length ? (
        orders.map((order) => (
          <div key={order._id} className="rounded-xl border border-white/10 bg-slate-900 p-4">
            <p className="font-semibold">{order.restaurant?.name}</p>
            <p className="text-sm text-slate-300">
              {order.address?.line1}, {order.address?.city}
            </p>
            <p className="mt-1 text-sm text-gokart-orange">{order.status}</p>
            <div className="mt-3 flex gap-2">
              <button
                onClick={() => updateStatus(order._id, "Out for Delivery")}
                disabled={pendingOrderId === order._id}
                className="rounded border border-white/20 px-3 py-1 disabled:opacity-60"
              >
                Out for Delivery
              </button>
              <button
                onClick={() => updateStatus(order._id, "Delivered")}
                disabled={pendingOrderId === order._id}
                className="rounded bg-gokart-green px-3 py-1 text-black disabled:opacity-60"
              >
                Delivered
              </button>
            </div>
          </div>
        ))
      ) : (
        <div className="rounded-xl border border-dashed border-white/20 p-6 text-center text-slate-300">No assigned orders.</div>
      )}
    </div>
  );
};

export default DeliveryDashboardPage;
