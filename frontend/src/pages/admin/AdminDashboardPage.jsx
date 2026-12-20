import { useEffect, useRef, useState } from "react";
import { Activity, ArrowRight, Bike, Check, ChevronLeft, ChevronRight, CircleDollarSign, ClipboardList, LayoutDashboard, MessageSquare, RefreshCw, Search, Store, Users, X } from "lucide-react";
import toast from "react-hot-toast";
import client from "../../api/client";
import Loader from "../../components/common/Loader";
import { formatCurrency, formatDateTime } from "../../utils/format";

const tabs = [
  ["Overview", LayoutDashboard], ["Orders", ClipboardList], ["Customers", Users],
  ["Restaurants", Store], ["Couriers", Bike], ["Feedback", MessageSquare], ["Activity", Activity]
];
const panel = "rounded-2xl border border-white/10 bg-slate-900";
const button = "inline-flex items-center justify-center gap-2 rounded-lg border border-white/15 px-3 py-2 text-sm font-medium hover:bg-white/10 disabled:opacity-40 disabled:cursor-not-allowed";
const primary = "inline-flex items-center justify-center gap-2 rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-orange-400 disabled:opacity-50";
const short = id => "#" + id.slice(-7).toUpperCase();
const pending = order => !["Delivered", "Rejected"].includes(order.status);
const nextStatus = { Placed: "Accepted", Accepted: "Preparing", Preparing: "Ready" };
const PAGE_SIZE = 8;

function Badge({ children, alert }) {
  return <span className={"inline-flex rounded-full px-2.5 py-1 text-xs font-medium " + (alert ? "bg-amber-400/10 text-amber-300" : "bg-emerald-400/10 text-emerald-300")}>{children}</span>;
}

function Dialog({ title, close, busy, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const element = ref.current;
    element.showModal();
    return () => element.close();
  }, []);
  return (
    <dialog ref={ref} aria-label={title} onCancel={event => { event.preventDefault(); if (!busy) close(); }}
      className="w-[min(92vw,480px)] rounded-2xl border border-white/15 bg-slate-900 p-6 text-white shadow-2xl backdrop:bg-black/75">
      <header className="mb-4 flex items-start justify-between gap-4">
        <h2 className="text-xl font-semibold">{title}</h2>
        <button aria-label="Close" disabled={busy} onClick={close}><X size={20} /></button>
      </header>
      {children}
    </dialog>
  );
}

function Overview({ data, open }) {
  const [measure, setMeasure] = useState("Orders");
  const days = new Map();
  for (const order of [...data.Orders].reverse()) {
    const date = new Date(order.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "2-digit" });
    const value = measure === "Orders" ? 1 : order.status === "Delivered" ? order.total : 0;
    days.set(date, (days.get(date) || 0) + value);
  }
  const points = [...days].slice(-10);
  const max = Math.max(1, ...points.map(([, value]) => value));
  const queue = [
    ["Orders", "Open", "Open orders", data.Orders.filter(pending).length],
    ["Feedback", "New", "Unread feedback", data.Feedback.filter(f => !f.reviewed).length],
    ["Restaurants", "Paused", "Paused listings", data.Restaurants.filter(r => r.listingPaused).length],
    ["Couriers", "Available", "Available couriers", data.Couriers.filter(p => p.isAvailable).length]
  ];
  return <div className="grid gap-4 lg:grid-cols-[1.8fr_1fr]">
    <section className={panel + " min-w-0 p-5"}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h2 className="text-lg font-semibold">Order trends</h2><p className="text-sm text-slate-400">Last 10 days with orders</p></div>
        <div className="flex rounded-lg bg-slate-950 p-1">
          {["Orders", "Revenue"].map(m => <button key={m} onClick={() => setMeasure(m)} aria-pressed={measure === m}
            className={"rounded-md px-3 py-1.5 text-xs font-semibold " + (measure === m ? "bg-slate-700 text-white" : "text-slate-400")}>{m}</button>)}
        </div>
      </div>
      {points.length ? <div className="mt-5 flex gap-2 overflow-x-auto bg-[linear-gradient(to_bottom,#ffffff0d_1px,transparent_1px)] bg-[size:100%_40px]">
        {points.map(([date, value]) => <div key={date} className="flex h-48 min-w-[62px] flex-1 flex-col items-center justify-end gap-2">
          <span className="text-xs font-medium">{measure === "Orders" ? value : formatCurrency(value)}</span>
          <div className="w-3/5 max-w-16 rounded-t-md bg-gradient-to-t from-orange-600 to-orange-400" style={{ height: 125 * value / max }} />
          <span className="whitespace-nowrap text-[11px] text-slate-400">{date}</span>
        </div>)}
      </div> : <p className="py-16 text-center text-slate-400">No orders yet.</p>}
    </section>
    <section className={panel + " p-5"}>
      <h2 className="mb-3 text-lg font-semibold">Operations</h2>
      {queue.map(([tab, filter, label, count]) => <button key={tab} onClick={() => open(tab, filter)}
        className="flex w-full items-center gap-3 border-t border-white/10 py-4 text-sm text-slate-300 hover:text-orange-300">
        {label}<strong className="ml-auto text-base text-white">{count}</strong><ArrowRight size={16} /></button>)}
    </section>
  </div>;
}

function states(tab, row) {
  switch (tab) {
    case "Customers": return [row.suspended ? "Suspended" : "Enabled"];
    case "Couriers": return [row.isAvailable ? "Available" : "Paused"];
    case "Restaurants": return [row.listingPaused ? "Paused" : row.isActive ? "Listed" : "Closed", row.portalAccessEnabled ? "Unlocked" : "Locked"];
    case "Feedback": return [row.reviewed ? "Reviewed" : "New"];
    case "Orders": return [row.status, ...(pending(row) ? ["Open"] : []), row.paymentStatus];
    default: return [row.action];
  }
}

function Record({ tab, row: r, act, inspect }) {
  const [state] = states(tab, r);
  let title, details, actions, extra;
  if (tab === "Customers") {
    title = r.name;
    details = r.email;
    actions = <>
      <button className={button} onClick={() => act("Sign out customer", r.email, "users/" + r._id + "/sign-out", {}, "This ends all current sessions.", "post")}>Sign out</button>
      <button className={button} onClick={() => act(r.suspended ? "Restore customer" : "Suspend customer", r.email, "users/" + r._id, { suspended: !r.suspended }, r.suspended ? "They can sign in again." : "This signs them out and blocks new logins.")}>{r.suspended ? "Restore" : "Suspend"}</button>
    </>;
  } else if (tab === "Restaurants") {
    title = r.name;
    details = [r.portalLoginId || "No login ID", r.owner?.email, r.city].filter(Boolean).join(" · ");
    extra = <Badge alert={!r.portalAccessEnabled}>{r.portalAccessEnabled ? "Portal open" : "Portal locked"}</Badge>;
    const path = "restaurants/" + r._id;
    actions = <>
      <button className={button} onClick={() => act(r.listingPaused ? "Restore listing" : "Pause listing", title, path + "/listing", { listingPaused: !r.listingPaused }, r.listingPaused ? "Customers can order when the restaurant is open." : "Hide the restaurant and prevent new orders. Existing orders remain active.")}>{r.listingPaused ? "Restore listing" : "Pause listing"}</button>
      <button className={button} onClick={() => act(r.portalAccessEnabled ? "Lock portal" : "Unlock portal", title, path + "/access", { portalAccessEnabled: !r.portalAccessEnabled }, "This changes staff access only. Listing visibility is managed separately.")}>{r.portalAccessEnabled ? "Lock portal" : "Unlock portal"}</button>
      <button className={button} onClick={() => act("Issue restaurant password", title, path + "/credentials", { reset: true }, "Only this restaurant ID will receive a new password. Its previous password will stop working.", "post")}>{r.portalLoginId ? "Reset password" : "Create login"}</button>
    </>;
  } else if (tab === "Couriers") {
    title = r.user?.name || "Courier";
    details = [r.user?.email, r.vehicleType, (r.currentOrders?.length || 0) + " assigned"].join(" · ");
    actions = <button className={button} onClick={() => act(r.isAvailable ? "Pause new deliveries" : "Resume deliveries", title, "delivery-partners/" + r._id, { isAvailable: !r.isAvailable }, "Existing assignments are unchanged.")}>{r.isAvailable ? "Pause deliveries" : "Resume deliveries"}</button>;
  } else if (tab === "Feedback") {
    title = (r.user?.name || "Customer") + " · " + (r.restaurant?.name || "Restaurant");
    const ratings = r.ratings;
    details = <>{r.comment && <span className="mb-1 block text-slate-200">{r.comment}</span>}Food {ratings.foodQuality}/5 · Packaging {ratings.packaging}/5 · Delivery {ratings.deliveryExperience}/5 · Value {ratings.valueForMoney}/5</>;
    actions = <button className={button} onClick={() => act(r.reviewed ? "Reopen feedback" : "Mark reviewed", title, "feedback/" + r._id, { reviewed: !r.reviewed })}>{r.reviewed ? "Reopen" : "Mark reviewed"}</button>;
  } else if (tab === "Orders") {
    title = short(r._id) + " · " + (r.restaurant?.name || "Restaurant");
    details = [r.user?.name, formatDateTime(r.createdAt), r.paymentStatus].join(" · ");
    extra = <strong className="text-sm">{formatCurrency(r.total)}</strong>;
    actions = <button className={button} onClick={() => inspect(r)}>View order <ArrowRight size={15} /></button>;
  } else {
    title = r.action;
    details = [r.target, r.actor?.name || "Admin", formatDateTime(r.createdAt)].join(" · ");
  }
  return <li className="flex flex-wrap items-center gap-3 border-t border-white/10 px-5 py-4 hover:bg-white/[0.02]">
    <div className="min-w-0 flex-[1_1_245px] break-words"><h3 className="font-semibold">{title}</h3><div className="mt-1 text-sm text-slate-400">{details}</div></div>
    <div className="flex flex-wrap items-center gap-3">{extra}{tab !== "Activity" && <Badge alert={["Paused","Closed","Suspended","New","Rejected","Placed"].includes(state)}>{state}</Badge>}</div>
    {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
  </li>;
}

export default function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [tab, setTab] = useState("Overview");
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const [dialog, setDialog] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const revision = useRef(0);

  async function load() {
    const current = ++revision.current;
    setBusy(true);
    setError("");
    try {
      const [summary, users, restaurants, couriers, orders, feedback, history] = await Promise.all(
        ["dashboard", "users", "restaurants", "delivery-partners", "orders", "feedback", "activity"]
          .map(path => client.get("/admin/" + path).then(response => response.data))
      );
      if (current === revision.current) setData({
        metrics: summary.metrics, Customers: users.users.filter(u => u.role === "user"),
        Restaurants: restaurants.restaurants, Couriers: couriers.deliveryPartners, Orders: orders.orders,
        Feedback: feedback.feedbacks, Activity: history.events, updated: new Date()
      });
    } catch {
      if (current === revision.current) setError("Could not refresh the dashboard. Retry to see current records.");
    } finally {
      if (current === revision.current) setBusy(false);
    }
  }
  useEffect(() => { load(); return () => { revision.current++; }; }, []);

  function open(section, status = "All") {
    setTab(section);
    setQuery("");
    setFilter(status);
    setPage(0);
  }
  function act(title, name, path, body, description, method = "patch") {
    setDialog({ title, name, path, body, description, method });
  }
  async function confirm() {
    if (busy) return;
    setBusy(true);
    try {
      const { data: result } = await client[dialog.method]("/admin/" + dialog.path, dialog.body);
      if (result.credentials) setDialog({ title: "Save new credentials", credentials: result.credentials });
      else {
        setDialog(null);
        toast.success("Changes saved");
      }
      await load();
    } catch (err) {
      setDialog({ ...dialog, error: err.response?.data?.message || "Could not save. Refresh and try again." });
      setBusy(false);
    }
  }
  if (!data && !error) return <Loader text="Loading administration..." />;
  if (!data) return <div role="alert">{error} <button className={button} onClick={load}>Retry</button></div>;

  const rows = data[tab] || [];
  const options = [...new Set(rows.flatMap(row => states(tab, row)))];
  const filtered = rows.filter(row => (filter === "All" || states(tab, row).includes(filter)) &&
    [row._id, row.name, row.email, row.owner?.email, row.portalLoginId, row.city, row.user?.name,
      row.user?.email, row.restaurant?.name, row.comment, row.actor?.name, row.target, row.action,
      short(row._id)].join(" ").toLowerCase().includes(query.trim().toLowerCase()));
  const last = Math.max(0, Math.ceil(filtered.length / PAGE_SIZE) - 1);
  const index = Math.min(page, last);
  const order = dialog?.order;
  const cards = [
    ["Customers", data.Customers.length, data.metrics.activeUsers + " signed in", Users, "text-sky-300"],
    ["Orders", data.Orders.length, data.Orders.filter(pending).length + " open", ClipboardList, "text-orange-400"],
    ["Delivered revenue", formatCurrency(data.metrics.totalRevenue), "All time", CircleDollarSign, "text-emerald-300"],
    ["Restaurants", data.Restaurants.length, data.Restaurants.filter(r => r.isActive && !r.listingPaused).length + " listed", Store, "text-violet-300"]
  ];

  return <div className="space-y-5 pb-12 text-white">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-3xl font-bold tracking-tight">Admin Dashboard</h1>
      <div className="flex items-center gap-3">
        <span className="text-xs text-slate-400">Updated {data.updated.toLocaleTimeString()}</span>
        <button className={button} disabled={busy} onClick={load}><RefreshCw size={15} className={busy ? "animate-spin" : ""} /> Refresh</button>
      </div>
    </div>
    {error && <p role="alert" className="rounded-xl bg-rose-500/10 p-3 text-rose-200">{error}</p>}
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {cards.map(([label, value, detail, Icon, color]) => <button key={label} className={panel + " p-4 text-left hover:border-white/30"}
        onClick={() => label === "Delivered revenue" ? open("Orders", "Delivered") : open(label)}>
        <div className="flex items-center justify-between gap-2 text-sm text-slate-300">{label}<Icon size={20} className={color + " shrink-0"} /></div>
        <div className="my-1 break-words text-xl font-bold tabular-nums sm:text-3xl">{value}</div>
        <div className="text-xs text-slate-400">{detail}</div>
      </button>)}
    </div>
    <nav aria-label="Administration" className="flex flex-wrap gap-1 border-b border-white/10 pb-2">
      {tabs.map(([name, Icon]) => <button key={name} onClick={() => open(name)} aria-pressed={tab === name}
        className={"flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium " + (tab === name ? "bg-orange-500/15 text-orange-300" : "text-slate-300 hover:bg-white/5")}>
        <Icon size={17} />{name}
      </button>)}
    </nav>
    {tab === "Overview" ? <>
      <Overview data={data} open={open} />
      <section className={panel}>
        <div className="flex items-center justify-between p-5"><h2 className="text-lg font-semibold">Recent orders</h2><button className="text-sm text-orange-300" onClick={() => open("Orders")}>View all orders</button></div>
        <ul>{data.Orders.slice(0, 4).map(row => <Record key={row._id} tab="Orders" row={row} inspect={order => setDialog({ title: short(order._id), order })} />)}</ul>
        {!data.Orders.length && <p className="p-5 text-slate-400">No orders yet.</p>}
      </section>
    </> : <section className={panel}>
      <div className="flex flex-wrap items-center gap-3 p-5">
        <h2 className="mr-auto text-lg font-semibold">{tab} <span className="text-sm font-normal text-slate-400">({filtered.length})</span></h2>
        <label className="flex min-w-0 items-center gap-2 rounded-lg border border-white/15 bg-slate-950 px-3">
          <Search size={16} className="text-slate-400" />
          <input type="search" aria-label={"Search " + tab} className="w-full bg-transparent py-2 text-sm" value={query} placeholder={"Search " + tab.toLowerCase()} onChange={e => { setQuery(e.target.value); setPage(0); }} />
        </label>
        <select aria-label="Filter records" value={filter} onChange={e => { setFilter(e.target.value); setPage(0); }} className="max-w-full rounded-lg border border-white/15 bg-slate-950 px-3 py-2 text-sm">
          {[...new Set(["All", ...options, filter])].map(value => <option key={value}>{value}</option>)}
        </select>
      </div>
      {tab === "Restaurants" && <div className="flex flex-wrap gap-2 px-5 pb-4">
        <button className={button} onClick={() => act("Create missing logins", "All eligible restaurants", "restaurants/generate-portal-credentials", { reset: false }, "Existing logins will stay unchanged.", "post")}>Create missing logins</button>
        <button className={button} onClick={() => act("Reset all passwords", "All eligible restaurant IDs", "restaurants/generate-portal-credentials", { reset: true }, "This invalidates every restaurant ID password and signs out all restaurant ID sessions. Save the new passwords immediately.", "post")}>Reset all restaurant passwords</button>
      </div>}
      {tab === "Activity" && <p className="px-5 pb-3 text-sm text-slate-400">Latest 100 admin changes</p>}
      <ul>{filtered.slice(index * PAGE_SIZE, (index + 1) * PAGE_SIZE).map(row => <Record key={row._id} tab={tab} row={row} act={act} inspect={order => setDialog({ title: short(order._id), order })} />)}</ul>
      {!filtered.length && <div className="border-t border-white/10 p-10 text-center text-slate-400">No matching records. <button className="text-orange-300" onClick={() => open(tab)}>Clear filters</button></div>}
      {last > 0 && <footer className="flex items-center justify-end gap-3 border-t border-white/10 p-4 text-sm"><button aria-label="Previous" className={button} disabled={!index} onClick={() => setPage(index - 1)}><ChevronLeft size={16} /></button>Page {index + 1} of {last + 1}<button aria-label="Next" disabled={index === last} className={button} onClick={() => setPage(index + 1)}><ChevronRight size={16} /></button></footer>}
    </section>}
    {dialog && <Dialog title={dialog.title} busy={busy} close={() => setDialog(null)}>
      {order ? <div className="space-y-4">
        <p>{order.restaurant?.name} · {order.user?.name}</p>
        <p className="text-sm text-slate-300">{order.status} · Payment {order.paymentStatus} · {order.deliveryPartner?.user?.name || "Unassigned"}</p>
        <ul className="space-y-2 border-y border-white/10 py-3">{order.items.map((item, i) => <li key={i}>{item.quantity} × {item.name}</li>)}</ul>
        <p className="font-semibold">Total {formatCurrency(order.total)}</p>
        <div className="flex flex-wrap gap-2">
          {!order.deliveryPartner && nextStatus[order.status] && ["Paid", "COD"].includes(order.paymentStatus) && <button className={primary} onClick={() => act("Mark " + nextStatus[order.status], short(order._id), "orders/" + order._id, { status: nextStatus[order.status] }, "The customer and restaurant will receive this update.")}>Mark {nextStatus[order.status]}</button>}
          {!order.deliveryPartner && order.status === "Placed" && order.paymentStatus !== "Paid" && <button className={button} onClick={() => act("Reject order", short(order._id), "orders/" + order._id, { status: "Rejected" }, "This closes the unpaid order.")}>Reject order</button>}
        </div>
      </div> : dialog.credentials ? <div className="space-y-4">
        <p className="text-sm text-slate-300">{dialog.credentials.some(c => c.generated) ? "Save these passwords now. They cannot be displayed again." : "No missing logins found."}</p>
        {dialog.credentials.filter(c => c.generated).map(c => <div key={c.restaurantId} className="rounded-lg bg-slate-950 p-3"><p>{c.restaurantName} · {c.portalLoginId}</p><code className="select-all break-all text-orange-300">{c.password}</code></div>)}
        <button className={primary} onClick={() => setDialog(null)}>Done</button>
      </div> : <>
        <p className="break-words font-medium">{dialog.name}</p>
        <p className="mt-2 text-sm text-slate-300">{dialog.description}</p>
        {dialog.error && <p role="alert" className="mt-3 text-rose-300">{dialog.error}</p>}
        <footer className="mt-6 flex justify-end gap-3"><button className={button} disabled={busy} onClick={() => setDialog(null)}>Cancel</button><button className={primary} disabled={busy} onClick={confirm}><Check size={16} />{busy ? "Saving..." : "Confirm"}</button></footer>
      </>}
    </Dialog>}
  </div>;
}
