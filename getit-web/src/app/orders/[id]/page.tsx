"use client";

import { Suspense, useCallback, useEffect, useState, type ReactNode } from "react";
import { useParams, useRouter } from "next/navigation";
import { ShieldCheck, User, X } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { formatPrice } from "@/lib/currency";
import { fetchCatalogOrder, isActiveOrder, type Order } from "@/lib/orders";
import { AUTH_ENTRY, setNext } from "@/lib/session";
import { useRequireAuth } from "@/lib/useRequireAuth";

function Row({ label, value, bold }: { label: string; value: ReactNode; bold?: boolean }) {
  return <div className="flex items-start justify-between gap-4 py-1.5 text-sm">
    <span className="shrink-0 whitespace-nowrap text-[#0f1a12]/60">{label}</span>
    <span className={`text-right ${bold ? "font-extrabold" : "font-medium"}`}>{value}</span>
  </div>;
}

function Radar() {
  const chip = "absolute flex h-9 w-9 items-center justify-center rounded-xl border-2 border-[#4bd381] bg-white";
  return <div className="relative mx-auto flex h-72 w-72 items-center justify-center" aria-hidden>
    <span className="absolute inset-0 rounded-full bg-[#f0fbf4]" />
    <span className="absolute inset-9 rounded-full bg-[#dff6e8]" />
    <span className="absolute inset-[4.5rem] rounded-full bg-[#b9ecce]" />
    <span className="absolute inset-[4.5rem] animate-ping rounded-full bg-[#4bd381]/25 motion-reduce:animate-none" />
    <span className="relative flex h-20 w-20 items-center justify-center rounded-full bg-[#4bd381]"><ShieldCheck size={34} /></span>
    <span className={`${chip} left-3 top-12`}><User size={18} /></span>
    <span className={`${chip} right-1 top-5`}><User size={18} /></span>
    <span className={`${chip} bottom-9 right-12`}><User size={18} /></span>
  </div>;
}

function OrderStatus() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const ready = useRequireAuth();
  const [order, setOrder] = useState<Order | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const load = useCallback(async () => {
    try {
      const result = await fetchCatalogOrder(id);
      setOrder(result);
      setMessage(result ? "" : "Order not found.");
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        setNext(`/orders/${id}`);
        router.replace(AUTH_ENTRY);
      } else setMessage("Could not load this order. Please try again.");
    }
  }, [id, router]);
  useEffect(() => { if (ready) load(); }, [ready, load]);
  const polling = order ? isActiveOrder(order) : false;
  useEffect(() => {
    if (!ready || !polling) return;
    const timer = window.setInterval(() => {
      setNow(Date.now());
      if (!document.hidden) load();
    }, 4000);
    return () => window.clearInterval(timer);
  }, [ready, polling, load]);

  async function action(kind: "dev-pay" | "cancel") {
    setBusy(true);
    try {
      await api(`/orders/${encodeURIComponent(id)}/${kind}`, { method: "POST" });
      if (kind === "cancel") setConfirmCancel(false);
      await load();
    } catch (e) {
      if (kind === "cancel") { setConfirmCancel(false); await load(); }
      setMessage(e instanceof ApiError && e.status === 409
        ? e.message
        : kind === "cancel" ? "Could not cancel this order." : "Could not simulate payment. Please try again.");
    }
    finally { setBusy(false); }
  }

  if (!ready) return null;
  if (!order) return <div className="p-6 text-center">{message || "Loading order…"}</div>;
  if (order.status === "Cancelled") return <div className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
    <p className="text-lg font-bold">Order cancelled</p>
    <button onClick={() => router.replace("/orders")} className="rounded-full bg-[#4bd381] px-6 py-3 font-bold">Back to orders</button>
  </div>;
  const unpaid = order.status === "Awaiting payment";
  const searching = order.status.toLowerCase() === "finding runner";
  const waitedMin = order.paidAt ? (now - new Date(order.paidAt).getTime()) / 60000 : 0;
  return <div className="min-h-dvh bg-white text-[#0f1a12]">
    <div className="mx-auto w-full max-w-md px-5 pb-40 pt-6">
      <header className="relative flex items-center justify-center">
        <button onClick={() => router.push("/orders")} aria-label="Close" className="absolute left-0 flex h-10 w-10 items-center justify-center rounded-full hover:bg-black/5"><X size={22} /></button>
        <h1 className="text-base font-bold">{unpaid ? "Payment" : searching ? "Finding your runner" : "Order details"}</h1>
      </header>
      {unpaid ? <div className="mt-16 text-center">
        <p className="text-xl font-extrabold">Waiting for payment</p>
        <p className="mt-2 text-sm text-[#0f1a12]/60">We will start looking for a runner as soon as {formatPrice(order.total)} is received.</p>
        {process.env.NEXT_PUBLIC_ALLOW_DEV_PAY === "1" && <button onClick={() => action("dev-pay")} disabled={busy} className="mt-6 rounded-full border-2 border-dashed border-[#0f1a12]/40 px-5 py-2 text-sm font-semibold disabled:opacity-50">Simulate payment (dev only)</button>}
      </div> : searching ? <div className="mt-8 text-center">
        <Radar />
        <h2 className="mt-8 text-2xl font-extrabold leading-tight">{waitedMin >= 10 ? "No runner available right now" : `Finding a verified runner near ${order.storeName}`}</h2>
        <p className="mt-2 text-sm text-[#0f1a12]/60">{waitedMin >= 10 ? "You can keep waiting or cancel this order." : waitedMin >= 2 ? "This is taking longer than usual. Hang tight." : "This usually takes under 2 minutes."}</p>
      </div> : <div className="mt-16 text-center"><p className="text-xl font-extrabold">{order.status}</p></div>}
      <div className="mt-8 rounded-2xl bg-[#fde4c1] p-4">
        <p className="mb-1 text-sm font-bold">Your order</p>
        <Row label="Store" value={order.storeName} />
        <Row label="Items" value={`${order.items.reduce((n, i) => n + i.qty, 0)} items`} />
        {order.deliveryAddress && <Row label="Deliver to" value={order.deliveryAddress} />}
        <Row label="Total" value={formatPrice(order.total)} bold />
      </div>
      {message && <p className="mt-3 text-sm text-red-600">{message}</p>}
    </div>
    {(unpaid || searching) && <div className="fixed inset-x-0 bottom-0 border-t border-black/5 bg-white px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4">
      <div className="mx-auto max-w-md"><button onClick={() => setConfirmCancel(true)} disabled={busy} className="w-full rounded-full border-2 border-[#0f1a12] py-4 font-bold transition hover:bg-black/5 disabled:opacity-50">Cancel order</button></div>
    </div>}
    {confirmCancel && <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-5 sm:items-center" role="dialog" aria-modal="true" aria-labelledby="cancel-title">
      <div className="w-full max-w-md rounded-3xl bg-white p-6">
        <h2 id="cancel-title" className="text-xl font-bold">Cancel this order?</h2>
        <p className="mt-2 text-sm text-[#0f1a12]/60">{unpaid ? "Your order has not been paid for yet." : "Your order is still waiting for a runner. Payment refunds are handled separately."}</p>
        <div className="mt-6 space-y-3">
          <button onClick={() => action("cancel")} disabled={busy} className="w-full rounded-full bg-[#4bd381] py-3 font-bold disabled:opacity-50">{busy ? "Cancelling…" : "Yes, cancel order"}</button>
          <button onClick={() => setConfirmCancel(false)} disabled={busy} className="w-full rounded-full border border-black/20 py-3 font-bold">Keep order</button>
        </div>
      </div>
    </div>}
  </div>;
}

export default function OrderStatusPage() {
  return <Suspense fallback={null}><OrderStatus /></Suspense>;
}
