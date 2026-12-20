import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import client from "../../api/client";
import { formatCurrency, formatDateTime } from "../../utils/format";

const sanitizeDigits = (value) => String(value || "").replace(/\D/g, "");

const CheckoutPage = () => {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const [method, setMethod] = useState(import.meta.env.PROD ? "COD" : "UPI");
  const [form, setForm] = useState({
    upiId: "",
    cardNumber: "4242424242424242",
    expiry: "12/30",
    cvv: "123"
  });
  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(false);

  const validationMessage = useMemo(() => {
    if (method === "UPI") {
      const upi = form.upiId.trim();
      if (!upi) return "Please enter your UPI ID";
      if (!/^[\w.-]{2,}@[\w.-]{2,}$/.test(upi)) return "Enter a valid UPI ID (example@upi)";
    }

    if (method === "Card") {
      if (form.cardNumber.length !== 16) return "Card number must be 16 digits";
      if (!/^(0[1-9]|1[0-2])\/(\d{2})$/.test(form.expiry)) return "Expiry must be in MM/YY format";
      if (form.cvv.length !== 3) return "CVV must be 3 digits";
    }

    return "";
  }, [form.cardNumber.length, form.cvv.length, form.expiry, form.upiId, method]);

  const pay = async () => {
    if (validationMessage) {
      toast.error(validationMessage);
      return;
    }

    setLoading(true);
    try {
      const payload = { orderId, method, ...(method === "COD" ? {} : form) };
      const { data } = await client.post("/payment/dummy-pay", payload);
      if (data.payment.status === "success") {
        setInvoice(data.invoice);
        toast.success(method === "COD" ? "Cash on delivery confirmed" : "Payment successful");
        setTimeout(() => navigate(`/orders/${orderId}`), 1600);
      } else {
        toast.error("Dummy payment failed (test card mismatch)");
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Payment failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl rounded-2xl border border-white/10 bg-slate-900 p-6">
      <h1 className="text-3xl font-bold">Checkout</h1>
      {!import.meta.env.PROD && <p className="text-sm text-slate-400">Test payments only. Use the provided test card.</p>}
      <p className="mt-1 text-xs text-slate-400">Order: {orderId}</p>

      <div className="mt-4 grid grid-cols-3 gap-2">
        {(import.meta.env.PROD ? ["COD"] : ["UPI", "Card", "COD"]).map((m) => (
          <button
            key={m}
            onClick={() => setMethod(m)}
            disabled={loading}
            className={`rounded-lg px-3 py-2 ${method === m ? "bg-gokart-orange" : "bg-black/20"}`}
          >
            {m}
          </button>
        ))}
      </div>

      {method === "UPI" && (
        <input
          className="mt-4 w-full rounded-lg border border-white/15 bg-black/20 px-3 py-2"
          placeholder="your@upi"
          value={form.upiId}
          onChange={(e) => setForm({ ...form, upiId: e.target.value })}
        />
      )}

      {method === "Card" && (
        <div className="mt-4 space-y-2">
          <input
            className="w-full rounded-lg border border-white/15 bg-black/20 px-3 py-2"
            value={form.cardNumber}
            inputMode="numeric"
            maxLength={16}
            onChange={(e) =>
              setForm({
                ...form,
                cardNumber: sanitizeDigits(e.target.value).slice(0, 16)
              })
            }
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              className="rounded-lg border border-white/15 bg-black/20 px-3 py-2"
              value={form.expiry}
              maxLength={5}
              placeholder="MM/YY"
              onChange={(e) => {
                const raw = sanitizeDigits(e.target.value).slice(0, 4);
                const formatted = raw.length > 2 ? `${raw.slice(0, 2)}/${raw.slice(2)}` : raw;
                setForm({ ...form, expiry: formatted });
              }}
            />
            <input
              className="rounded-lg border border-white/15 bg-black/20 px-3 py-2"
              value={form.cvv}
              inputMode="numeric"
              maxLength={3}
              onChange={(e) => setForm({ ...form, cvv: sanitizeDigits(e.target.value).slice(0, 3) })}
            />
          </div>
        </div>
      )}

      {validationMessage && method !== "COD" && (
        <p className="mt-3 text-sm text-gokart-orange">{validationMessage}</p>
      )}

      <button
        onClick={pay}
        disabled={loading || (!!validationMessage && method !== "COD")}
        className="mt-5 w-full rounded-lg bg-gokart-green py-2 font-semibold text-black disabled:opacity-70"
      >
        {loading ? "Processing..." : method === "COD" ? "Confirm cash on delivery" : "Pay & Confirm"}
      </button>

      {invoice && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="mt-5 rounded-xl border border-gokart-green/30 bg-gokart-green/10 p-4"
        >
          <p className="font-bold text-gokart-green">{method === "COD" ? "Pay on delivery" : "Payment Success"}</p>
          <p className="text-sm">Order: {invoice.orderId}</p>
          <p className="text-sm">Amount: {formatCurrency(invoice.amount)}</p>
          <p className="text-sm">Txn Date: {formatDateTime(invoice.date)}</p>
        </motion.div>
      )}
    </div>
  );
};

export default CheckoutPage;
