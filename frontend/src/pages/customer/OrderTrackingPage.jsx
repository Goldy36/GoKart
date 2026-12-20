import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import client from "../../api/client";
import socket from "../../api/socket";
import { useAuth } from "../../context/AuthContext";
import Loader from "../../components/common/Loader";
import { formatCurrency, formatTime } from "../../utils/format";

const steps = ["Placed", "Accepted", "Preparing", "Ready", "Picked Up", "Out for Delivery", "Delivered"];

const OrderTrackingPage = () => {
  const { orderId } = useParams();
  const { user } = useAuth();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const { data } = await client.get(`/user/orders/${orderId}`);
        setOrder(data.order);
      } catch (err) {
        setError(err.response?.data?.message || "Could not load order tracking");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [orderId]);

  useEffect(() => {
    if (!user) return;
    socket.connect();
    const handler = (updatedOrder) => {
      if (updatedOrder._id === orderId) setOrder(updatedOrder);
    };
    socket.on("order:update", handler);
    return () => {
      socket.disconnect();
      socket.off("order:update", handler);
    };
  }, [user, orderId]);

  if (loading) return <Loader text="Tracking your order..." />;
  if (error) return <p className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">{error}</p>;
  if (!order) return null;

  const activeStep = steps.indexOf(order.status);
  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold">Real-Time Order Tracking</h1>
      <p className="text-slate-300">Order #{order._id}</p>
      {order.status === "Rejected" ? (
        <p role="status" className="rounded-xl bg-rose-500/10 p-4 text-rose-200">Order rejected. This order will not be delivered.</p>
      ) : (
      <div className="rounded-xl border border-white/10 bg-slate-900 p-4 text-sm text-slate-300">
        <p>ETA: {order.estimatedDeliveryMins ? `${order.estimatedDeliveryMins} min` : "Calculating"}</p>
        {order.estimatedDeliveryAt && <p>Expected By: {formatTime(order.estimatedDeliveryAt)}</p>}
        {typeof order.estimatedDistanceKm === "number" && <p>Distance: {order.estimatedDistanceKm} km</p>}
      </div>
      )}
      <div className="rounded-2xl border border-white/10 bg-slate-900 p-5">
        <h2 className="text-lg font-semibold">Order Items</h2>
        <div className="mt-3 space-y-3">
          {(order.items || []).map((item, index) => (
            <div key={`${item.foodItem || item.name}-${index}`} className="rounded-lg border border-white/10 bg-black/20 p-3">
              <p className="font-medium">
                {item.name} x {item.quantity} - {formatCurrency((item.price || 0) * (item.quantity || 0))}
              </p>
              {item.customization?.toppings?.length > 0 && (
                <p className="mt-1 text-sm text-slate-300">
                  Toppings:{" "}
                  {item.customization.toppings
                    .map((topping) => {
                      const qtyLabel = topping.quantity > 1 ? ` x${topping.quantity}` : "";
                      const price = Number(topping.totalPrice || 0);
                      const priceLabel = price > 0 ? ` (${formatCurrency(price)})` : "";
                      return `${topping.name}${qtyLabel}${priceLabel}`;
                    })
                    .join(", ")}
                </p>
              )}
              {item.customization?.specialInstructions && (
                <p className="mt-1 text-sm text-slate-300">
                  Special instructions: {item.customization.specialInstructions}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
      {order.status !== "Rejected" && <div className="rounded-2xl border border-white/10 bg-slate-900 p-5">
        <ol className="space-y-3">
          {steps.map((step, index) => (
            <li key={step} className="flex items-center gap-3">
              <span className={`h-4 w-4 rounded-full ${index <= activeStep ? "bg-gokart-green" : "bg-slate-600"}`} />
              <span className={index <= activeStep ? "text-white" : "text-slate-400"}>{step}</span>
            </li>
          ))}
        </ol>
      </div>}
    </div>
  );
};

export default OrderTrackingPage;
