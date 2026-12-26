"use client";

import { Suspense, useCallback, useEffect, useState, type ReactNode } from "react";
import { useParams, useRouter } from "next/navigation";
import { ShieldCheck, User, X } from "lucide-react";
import { ApiError } from "@/lib/api";
import {
  cancelErrand,
  devPayErrand,
  fetchErrand,
  fetchPlace,
  placeLabel,
  type Errand,
} from "@/lib/errands";
import { AUTH_ENTRY, setNext } from "@/lib/session";

const POLL_MS = 4000;
const SLOW_AFTER_MIN = 2;
const GIVE_UP_AFTER_MIN = 10;
const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;

function Row({ label, value, bold }: { label: string; value: ReactNode; bold?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-4 py-1.5 text-sm">
      <span className="shrink-0 whitespace-nowrap text-[#0f1a12]/60">{label}</span>
      <span className={`text-right ${bold ? "font-extrabold" : "font-medium"}`}>{value}</span>
    </div>
  );
}

function Radar() {
  const chip =
    "absolute flex h-9 w-9 items-center justify-center rounded-xl border-2 border-[#4bd381] bg-white";
  return (
    <div className="relative mx-auto flex h-72 w-72 items-center justify-center" aria-hidden>
      <span className="absolute inset-0 rounded-full bg-[#f0fbf4]" />
      <span className="absolute inset-9 rounded-full bg-[#dff6e8]" />
      <span className="absolute inset-[4.5rem] rounded-full bg-[#b9ecce]" />
      <span className="absolute inset-[4.5rem] animate-ping rounded-full bg-[#4bd381]/25 motion-reduce:animate-none" />
      <span className="relative flex h-20 w-20 items-center justify-center rounded-full bg-[#4bd381]">
        <ShieldCheck size={34} />
      </span>
      <span className={`${chip} left-3 top-12`}><User size={18} /></span>
      <span className={`${chip} right-1 top-5`}><User size={18} /></span>
      <span className={`${chip} bottom-9 right-12`}><User size={18} /></span>
    </div>
  );
}

function ErrandStatus() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [errand, setErrand] = useState<Errand | null>(null);
  const [placeType, setPlaceType] = useState<string>();
  const [missing, setMissing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [error, setError] = useState("");
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(t);
  }, []);

  const load = useCallback(async () => {
    try {
      setErrand(await fetchErrand(id));
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        setNext(`/request/${id}`);
        router.replace(AUTH_ENTRY);
      } else if (e instanceof ApiError && e.status === 404) {
        setMissing(true);
      } // other errors: the next poll retries
    }
  }, [id, router]);

  useEffect(() => {
    load();
  }, [load]);

  const status = errand?.status;
  useEffect(() => {
    if (status !== "awaiting_payment" && status !== "searching") return;
    const t = setInterval(load, POLL_MS);
    return () => clearInterval(t);
  }, [status, load]);

  const placeId = errand?.place_id;
  useEffect(() => {
    if (!placeId) return;
    fetchPlace(placeId).then((p) => setPlaceType(p.placeType)).catch(() => {});
  }, [placeId]);

  async function cancel() {
    setBusy(true);
    setError("");
    try {
      await cancelErrand(id);
      setConfirmCancel(false);
      await load();
      setBusy(false);
    } catch (e) {
      setConfirmCancel(false);
      setError(
        e instanceof ApiError && e.status === 409
          ? "A runner has just picked this up, so it can no longer be cancelled here."
          : "Could not cancel. Please try again."
      );
      setBusy(false);
      load();
    }
  }

    async function devPay() {
        setBusy(true);
        setError("");
        try {
            await devPayErrand(id);
            await load();
        } catch (e) {
            console.error("dev-pay failed", e);
            setError(e instanceof ApiError ? `Dev pay failed (${e.status})` : "Dev pay failed");
        } finally {
            setBusy(false);
        }
    }
    function goBack() {
      if (window.history.length > 1) router.back();
      else router.replace("/home");
    }

  if (missing) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="font-bold">We could not find this errand.</p>
        <button onClick={() => router.replace("/")} className="rounded-full bg-[#4bd381] px-6 py-3 font-bold">
          Back home
        </button>
      </div>
    );
  }
  if (!errand) return null;

  if (errand.status === "cancelled") {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="text-lg font-bold">Errand cancelled</p>
        <button onClick={() => router.replace("/")} className="rounded-full bg-[#4bd381] px-6 py-3 font-bold">
          Back home
        </button>
      </div>
    );
  }

  // TODO: build the Runner found screen once the design is ready
  if (errand.status !== "awaiting_payment" && errand.status !== "searching") {
    return <div className="p-6 font-bold">Runner found (status: {errand.status})</div>;
  }

  const unpaid = errand.status === "awaiting_payment";
  const count = errand.errand_items.length;
  const waitedMin = errand.paid_at ? (now - new Date(errand.paid_at).getTime()) / 60000 : 0;
  const slow = !unpaid && waitedMin >= SLOW_AFTER_MIN;
  const noRunner = !unpaid && waitedMin >= GIVE_UP_AFTER_MIN;

  return (
    <div className="min-h-dvh bg-white text-[#0f1a12]">
      <div className="mx-auto w-full max-w-md px-5 pb-40 pt-6">
        <header className="relative flex items-center justify-center">
          <button
            onClick={goBack}
            aria-label="Close"
            className="absolute left-0 flex h-10 w-10 items-center justify-center rounded-full hover:bg-black/5"
          >
            <X size={22} />
          </button>
          <h1 className="text-base font-bold">{unpaid ? "Payment" : "Finding your runner"}</h1>
        </header>

        {unpaid ? (
          <div className="mt-16 text-center">
            <p className="text-xl font-extrabold">Waiting for payment</p>
            <p className="mt-2 text-sm text-[#0f1a12]/60">
              We will start looking for a runner as soon as {naira(errand.amount_held)} is received.
            </p>
            {process.env.NEXT_PUBLIC_ALLOW_DEV_PAY === "1" && (
              <button
                onClick={devPay}
                disabled={busy}
                className="mt-6 rounded-full border-2 border-dashed border-[#0f1a12]/40 px-5 py-2 text-sm font-semibold disabled:opacity-50"
              >
                Simulate payment (dev only)
              </button>
            )}
          </div>
        ) : (
          <div className="mt-8 text-center">
            <Radar />
            <h2 className="mt-8 text-2xl font-extrabold leading-tight">
              {noRunner
                ? "No runner available right now"
                : `Finding a verified runner near ${errand.place_name}`}
            </h2>
            <p className="mt-2 text-sm text-[#0f1a12]/60">
              {noRunner
                ? "You can keep waiting or cancel this errand."
                : slow
                ? "This is taking longer than usual. Hang tight."
                : "This usually takes under 2 minutes."}
            </p>
          </div>
        )}

        <div className="mt-8 rounded-2xl bg-[#fde4c1] p-4">
          <p className="mb-1 text-sm font-bold">Your errand</p>
          <Row
            label="Place"
            value={placeType ? `${errand.place_name} · ${placeLabel(placeType)}` : errand.place_name}
          />
          <Row label="Items" value={`${count} item${count === 1 ? "" : "s"}`} />
          <Row label="Shopping" value={errand.shop_mode === "live" ? "Live on video" : "From my list"} />
          <Row label="Deliver to" value={errand.delivery_address} />
          <Row label="Amount held" value={naira(errand.amount_held)} bold />
        </div>
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      </div>

      <div className="fixed inset-x-0 bottom-0 border-t border-black/5 bg-white px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4">
        <div className="mx-auto max-w-md">
          <button
            onClick={() => setConfirmCancel(true)}
            disabled={busy}
            className="w-full rounded-full border-2 border-[#0f1a12] py-4 font-bold transition hover:bg-black/5 disabled:opacity-50"
          >
            Cancel errand
          </button>
        </div>
      </div>
      {confirmCancel && <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-5 sm:items-center" role="dialog" aria-modal="true" aria-labelledby="cancel-errand-title">
        <div className="w-full max-w-md rounded-3xl bg-white p-6">
          <h2 id="cancel-errand-title" className="text-xl font-bold">Cancel this errand?</h2>
          <p className="mt-2 text-sm text-[#0f1a12]/60">{unpaid ? "Your errand has not been paid for yet." : "Your errand is still waiting for a runner. Payment refunds are handled separately."}</p>
          <div className="mt-6 space-y-3">
            <button onClick={cancel} disabled={busy} className="w-full rounded-full bg-[#4bd381] py-3 font-bold disabled:opacity-50">{busy ? "Cancelling…" : "Yes, cancel errand"}</button>
            <button onClick={() => setConfirmCancel(false)} disabled={busy} className="w-full rounded-full border border-black/20 py-3 font-bold">Keep errand</button>
          </div>
        </div>
      </div>}
    </div>
  );
}

export default function ErrandStatusPage() {
  return (
    <Suspense fallback={null}>
      <ErrandStatus />
    </Suspense>
  );
}
