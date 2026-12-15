"use client";

import { Suspense, useEffect, useState, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Lock, MapPin, Minus, Plus, Store, Video } from "lucide-react";
import AddressSheet, { type Address } from "@/components/errand/AddressSheet";
import PlacePicker from "@/components/errand/PlacePicker";
import { ApiError } from "@/lib/api";
import {
  createErrand,
  fetchFees,
  fetchPlace,
  placeLabel,
  type ErrandPlace,
  type Fees,
  type ShopMode,
} from "@/lib/errands";
import { AUTH_ENTRY, isLoggedIn, setNext } from "@/lib/session";
import { fetchAddresses } from "@/lib/addresses";

const BUDGET_CHIPS = [10000, 20000, 30000, 50000];
const MAX_BUDGET = 500000;

type Item = { id: string; name: string; note?: string; quantity: number };

const uid = () => Math.random().toString(36).slice(2, 10);
const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;

function ModeCard({
  selected,
  onSelect,
  title,
  badge,
  body,
  footer,
}: {
  selected: boolean;
  onSelect: () => void;
  title: string;
  badge?: string;
  body: string;
  footer?: ReactNode;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={`block w-full rounded-2xl border-2 p-4 text-left transition ${
        selected ? "border-[#4bd381] bg-[#e6f7ec]" : "border-black/10 bg-white hover:border-black/20"
      }`}
    >
      <span className="flex items-center gap-3">
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-[#0f1a12]">
          {selected && <span className="h-3 w-3 rounded-full bg-[#4bd381]" />}
        </span>
        <span className="font-bold text-[#0f1a12]">{title}</span>
        {badge && (
          <span className="rounded-full bg-[#fde4c1] px-2 py-0.5 text-[10px] font-bold tracking-wide text-[#0f1a12]">
            {badge}
          </span>
        )}
      </span>
      <span className="mt-2 block pl-9 text-sm text-[#0f1a12]/60">{body}</span>
      {footer && <span className="mt-2 block pl-9">{footer}</span>}
    </button>
  );
}

function Summary({
  fee,
  total,
  canSubmit,
  submitting,
  hint,
  error,
  onSubmit,
}: {
  fee: number;
  total: number;
  canSubmit: boolean;
  submitting: boolean;
  hint: string;
  error: string;
  onSubmit: () => void;
}) {
  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="font-bold text-[#0f1a12]">Amount held</p>
          <p className="text-sm text-[#0f1a12]/60">Budget + {naira(fee)} fees</p>
        </div>
        <p className="text-2xl font-extrabold text-[#0f1a12]">{naira(total)}</p>
      </div>
      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      <button
        onClick={onSubmit}
        disabled={!canSubmit}
        className="mt-4 w-full rounded-full bg-[#4bd381] py-4 text-base font-bold text-[#0f1a12] transition hover:brightness-105 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {submitting ? "Creating errand..." : "Find a runner"}
      </button>
      {hint && !submitting && <p className="mt-2 text-center text-xs text-[#0f1a12]/50">{hint}</p>}
    </div>
  );
}

function NewErrandForm() {
  const router = useRouter();
  const params = useSearchParams();

  const [place, setPlace] = useState<ErrandPlace | null>(null);
  const [items, setItems] = useState<Item[]>(() => {
    const first = params.get("item")?.trim();
    return first ? [{ id: uid(), name: first, quantity: 1 }] : [];
  });
  const [draft, setDraft] = useState("");
  const [mode, setMode] = useState<ShopMode>(params.get("live") === "1" ? "live" : "list");
  const [budget, setBudget] = useState(30000);
  const [note, setNote] = useState("");
  const [address, setAddress] = useState<Address | null>(null);
  const [fees, setFees] = useState<Fees>({ list: 1800, live: 1800 });
  const [pickerOpen, setPickerOpen] = useState(false);
  const [addressOpen, setAddressOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // errands need an account: send guests to login and bring them back here
  useEffect(() => {
    if (!isLoggedIn()) {
      setNext(`/request/new${window.location.search}`);
      router.replace(AUTH_ENTRY);
    }
  }, [router]);

  // ?place=<id> comes from market and store cards on the home page
  const placeParam = params.get("place");
  useEffect(() => {
    if (!placeParam) return;
    fetchPlace(placeParam).then(setPlace).catch(() => {});
  }, [placeParam]);

  useEffect(() => {
    fetchFees().then(setFees).catch(() => {});
  }, []);

  // start with the saved default address, if there is one
  useEffect(() => {
    fetchAddresses()
      .then((list) => {
        const a = list.find((x) => x.is_default) ?? list[0];
        if (a) setAddress({ id: a.id, label: a.label, text: a.address });
      })
      .catch(() => {});
  }, []);

  // "Plantain, 1 bunch ripe" becomes name "Plantain" with a note
  function addItem() {
    const [rawName, ...rest] = draft.split(",");
    const name = rawName.trim();
    if (!name) return;
    const itemNote = rest.join(",").trim();
    setItems((prev) => [...prev, { id: uid(), name, note: itemNote || undefined, quantity: 1 }]);
    setDraft("");
  }

  // minus at quantity 1 removes the item
  function changeQty(id: string, delta: number) {
    setItems((prev) =>
      prev.flatMap((it) => {
        if (it.id !== id) return [it];
        const q = it.quantity + delta;
        return q <= 0 ? [] : [{ ...it, quantity: Math.min(q, 99) }];
      })
    );
  }

  const fee = fees[mode];
  const total = budget + fee;
  const hint = !place
    ? "Choose where your runner should go"
    : items.length === 0
    ? "Add at least one item"
    : !budget
    ? "Enter a budget"
    : !address
    ? "Add a delivery address"
    : "";
  const canSubmit = hint === "" && !submitting;

  async function submit() {
    if (!place || !address || !canSubmit) return;
    setSubmitting(true);
    setError("");
    try {
      const res = await createErrand({
        place_id: place.id ?? null,
        place_name: place.name,
        shop_mode: mode,
        budget,
        note: note.trim() || null,
        delivery_label: address.label || null,
        delivery_address: address.text,
        items: items.map((i) => ({ name: i.name, note: i.note ?? null, quantity: i.quantity })),
      });
      router.replace(`/request/${res.id}`);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        setNext("/request/new");
        router.push(AUTH_ENTRY);
        return;
      }
      setError("Could not create your errand. Please try again.");
      setSubmitting(false);
    }
  }

  const summaryProps = { fee, total, canSubmit, submitting, hint, error, onSubmit: submit };

  return (
    <div className="min-h-dvh bg-[#fafaf9] text-[#0f1a12]">
      <div className="mx-auto w-full max-w-5xl px-5 pb-48 pt-6 lg:px-10 lg:pb-16 lg:pt-10">
        <header className="relative flex items-center justify-center">
          <button
            onClick={() => router.back()}
            aria-label="Back"
            className="absolute left-0 flex h-10 w-10 items-center justify-center rounded-full transition hover:bg-black/5"
          >
            <ArrowLeft size={22} />
          </button>
          <h1 className="text-base font-bold text-[#0f1a12] lg:text-xl">New Errand</h1>
        </header>

        <div className="mt-6 lg:mt-10 lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-10">
          <div className="space-y-8">
            {/* Where */}
            <section>
              <h2 className="text-lg font-bold text-[#0f1a12]">Where should your runner go?</h2>
              <div className="mt-3 flex items-center gap-3 rounded-2xl border-[1.5px] border-[#0f1a12] bg-white p-3">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#fde4c1]">
                  <Store size={22} />
                </span>
                <div className="min-w-0 flex-1">
                  {place ? (
                    <>
                      <p className="truncate font-semibold text-[#0f1a12]">{place.name}</p>
                      <p className="truncate text-sm text-[#0f1a12]/50">
                        {place.id ? placeLabel(place.placeType) : "Not listed"}
                        {place.etaMinutes ? ` · ${place.etaMinutes} min away` : ""}
                      </p>
                    </>
                  ) : (
                    <p className="text-[#0f1a12]/50">Choose a shop or market</p>
                  )}
                </div>
                <button
                  onClick={() => setPickerOpen(true)}
                  className="px-2 text-sm font-bold text-[#1f9d55]"
                >
                  {place ? "Change" : "Choose"}
                </button>
              </div>
              <p className="mt-2 text-xs text-[#0f1a12]/50">
                Local market or corner shop? Tap Change to pick one, or type its name.
              </p>
            </section>

            {/* Shopping list */}
            <section>
              <h2 className="text-lg font-bold text-[#0f1a12]">Your shopping list</h2>
              {items.length > 0 && (
                <ul className="mt-3 divide-y divide-black/10 overflow-hidden rounded-2xl border border-black/15 bg-white">
                  {items.map((it) => (
                    <li key={it.id} className="flex items-center justify-between gap-3 px-4 py-3">
                      <div className="min-w-0">
                        <p className="truncate font-medium text-[#0f1a12]">{it.name}</p>
                        {it.note && (
                          <p className="truncate text-xs text-[#0f1a12]/50">{it.note}</p>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center gap-3">
                        <button
                          onClick={() => changeQty(it.id, -1)}
                          aria-label={`Remove one ${it.name}`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#c9f2d9] transition hover:brightness-95"
                        >
                          <Minus size={16} strokeWidth={3} />
                        </button>
                        <span className="w-4 text-center font-semibold">{it.quantity}</span>
                        <button
                          onClick={() => changeQty(it.id, 1)}
                          aria-label={`Add one ${it.name}`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#c9f2d9] transition hover:brightness-95"
                        >
                          <Plus size={16} strokeWidth={3} />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-3 flex items-center gap-2 rounded-2xl border-[1.5px] border-[#0f1a12] bg-white py-2 pl-4 pr-2">
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addItem();
                    }
                  }}
                  maxLength={120}
                  placeholder="Type an item, e.g. 2 packs of Indomie"
                  className="min-w-0 flex-1 bg-transparent py-2 outline-none placeholder:text-[#0f1a12]/40"
                />
                <button
                  onClick={addItem}
                  disabled={!draft.trim()}
                  className="rounded-full bg-[#4bd381] px-5 py-2.5 font-bold text-[#0f1a12] transition hover:brightness-105 disabled:opacity-40"
                >
                  Add
                </button>
              </div>
              <p className="mt-2 text-xs text-[#0f1a12]/50">
                Tip: add details after a comma, e.g. Plantain, 1 bunch ripe
              </p>
            </section>

            {/* Shop mode */}
            <section>
              <h2 className="text-lg font-bold text-[#0f1a12]">How should your runner shop?</h2>
              <div role="radiogroup" className="mt-3 space-y-3">
                <ModeCard
                  selected={mode === "list"}
                  onSelect={() => setMode("list")}
                  title="Shop from my list"
                  body="Your runner buys what is on your list and brings it to you."
                />
                <ModeCard
                  selected={mode === "live"}
                  onSelect={() => setMode("live")}
                  title="Shop live on video"
                  badge="PLUS"
                  body="Video call your runner and pick items as they walk through the store."
                  footer={
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#c9f2d9] px-2.5 py-1 text-xs font-semibold text-[#0f1a12]">
                      <Video size={12} /> 1 free trial call
                    </span>
                  }
                />
              </div>
            </section>

            {/* Budget */}
            <section>
              <h2 className="text-lg font-bold text-[#0f1a12]">Estimated budget</h2>
              <div className="mt-3 flex items-center rounded-2xl border-[1.5px] border-[#0f1a12] bg-white px-4">
                <span className="text-2xl font-bold text-[#0f1a12]">₦</span>
                <input
                  inputMode="numeric"
                  aria-label="Estimated budget in naira"
                  value={budget ? budget.toLocaleString("en-NG") : ""}
                  onChange={(e) => {
                    const n = Number(e.target.value.replace(/\D/g, ""));
                    setBudget(Math.min(n, MAX_BUDGET));
                  }}
                  placeholder="0"
                  className="w-full bg-transparent py-3.5 pl-1 text-2xl font-bold outline-none"
                />
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {BUDGET_CHIPS.map((c) => (
                  <button
                    key={c}
                    onClick={() => setBudget(c)}
                    className={`rounded-full px-4 py-2 text-sm transition ${
                      budget === c
                        ? "bg-[#4bd381] font-semibold text-[#0f1a12]"
                        : "bg-[#e5e5e5] text-[#0f1a12]/70 hover:bg-[#dcdcdc]"
                    }`}
                  >
                    {naira(c)}
                  </button>
                ))}
              </div>
              <p className="mt-3 flex items-start gap-2 rounded-xl bg-[#e4f6ea] px-3 py-3 text-sm text-[#0f1a12]/70">
                <Lock size={16} className="mt-0.5 shrink-0" />
                We hold this safely. Whatever your runner does not spend is refunded after they
                share the receipt.
              </p>
            </section>

            {/* Note */}
            <section>
              <h2 className="text-lg font-bold text-[#0f1a12]">Note for your runner (optional)</h2>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={500}
                rows={3}
                placeholder="e.g. Pick ripe plantains. Call me before swapping any item."
                className="mt-3 w-full resize-none rounded-2xl border-[1.5px] border-[#0f1a12] bg-white px-4 py-3 outline-none placeholder:text-[#0f1a12]/40"
              />
            </section>

            {/* Deliver to */}
            <section>
              <h2 className="text-lg font-bold text-[#0f1a12]">Deliver to</h2>
              <div className="mt-3 flex items-center gap-3 rounded-2xl bg-[#fde4c1] p-3">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white">
                  <MapPin size={22} />
                </span>
                <div className="min-w-0 flex-1">
                  {address ? (
                    <>
                      <p className="font-semibold text-[#0f1a12]">
                        {address.label || "Delivery address"}
                      </p>
                      <p className="truncate text-sm text-[#0f1a12]/60">{address.text}</p>
                    </>
                  ) : (
                    <p className="text-[#0f1a12]/60">Add a delivery address</p>
                  )}
                </div>
                <button
                  onClick={() => setAddressOpen(true)}
                  className="px-2 text-sm font-bold text-[#1f9d55]"
                >
                  {address ? "Change" : "Add"}
                </button>
              </div>
            </section>
          </div>

          {/* Desktop summary */}
          <aside className="hidden lg:sticky lg:top-8 lg:block">
            <div className="rounded-2xl bg-white p-6 shadow-sm">
              <Summary {...summaryProps} />
            </div>
          </aside>
        </div>
      </div>

      {/* Mobile bottom bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-black/5 bg-white px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 shadow-[0_-8px_24px_rgba(0,0,0,0.06)] lg:hidden">
        <Summary {...summaryProps} />
      </div>

      <PlacePicker
        open={pickerOpen}
        current={place}
        onClose={() => setPickerOpen(false)}
        onPick={(p) => {
          setPlace(p);
          setPickerOpen(false);
        }}
      />
      <AddressSheet
        open={addressOpen}
        selectedId={address?.id}
        onClose={() => setAddressOpen(false)}
        onSelect={(a) => {
          setAddress(a);
          setAddressOpen(false);
        }}
        onDeleted={(id) => setAddress((a) => (a?.id === id ? null : a))}
      />
    </div>
  );
}

// useSearchParams needs a Suspense boundary in the App Router
export default function NewErrandPage() {
  return (
    <Suspense fallback={null}>
      <NewErrandForm />
    </Suspense>
  );
}