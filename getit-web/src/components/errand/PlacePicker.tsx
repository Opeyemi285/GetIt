"use client";

import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Pill,
  Plus,
  Search,
  ShoppingBag,
  ShoppingBasket,
  ShoppingCart,
  Store,
} from "lucide-react";
import { placeLabel, searchPlaces, type ErrandPlace } from "@/lib/errands";

const FILTERS: { label: string; type?: string }[] = [
  { label: "All" },
  { label: "Supermarkets", type: "supermarket" },
  { label: "Local markets", type: "local_market" },
  { label: "Corner shops", type: "corner_shop" },
  { label: "Pharmacies", type: "pharmacy" },
  { label: "Malls", type: "mall" },
  { label: "Fashion", type: "fashion" },
];

function PlaceIcon({ type }: { type?: string }) {
  switch (type) {
    case "supermarket":
      return <ShoppingCart size={20} />;
    case "local_market":
      return <ShoppingBasket size={20} />;
    case "pharmacy":
      return <Pill size={20} />;
    case "mall":
      return <ShoppingBag size={20} />;
    default:
      return <Store size={20} />;
  }
}

function PlaceSkeleton() {
  return (
    <div className="flex w-full items-center gap-3 rounded-2xl border-2 border-black/5 bg-white p-3">
      <div className="h-12 w-12 shrink-0 animate-pulse rounded-full bg-black/5" />
      <div className="min-w-0 flex-1 space-y-2">
        <div className="h-4 w-2/5 animate-pulse rounded bg-black/5" />
        <div className="h-3 w-3/5 animate-pulse rounded bg-black/5" />
      </div>
      <div className="h-6 w-6 shrink-0 animate-pulse rounded-full bg-black/5" />
    </div>
  );
}

function PlaceCard({
  place,
  selected,
  onSelect,
}: {
  place: ErrandPlace;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={`flex w-full items-center gap-3 rounded-2xl border-2 p-3 text-left transition ${
        selected ? "border-[#4bd381] bg-[#e6f7ec]" : "border-black/10 bg-white hover:border-black/20"
      }`}
    >
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#fde4c1] text-[#0f1a12]">
        <PlaceIcon type={place.placeType} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-bold text-[#0f1a12]">{place.name}</span>
        <span className="block truncate text-sm text-[#0f1a12]/50">
          {place.id ? placeLabel(place.placeType) : "Not listed"}
          {place.etaMinutes ? ` · ${place.etaMinutes} min away` : ""}
        </span>
      </span>
      <span
        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${
          selected ? "border-[#0f1a12]" : "border-[#bdbdbd]"
        }`}
      >
        {selected && <span className="h-3 w-3 rounded-full bg-[#4bd381]" />}
      </span>
    </button>
  );
}

export default function PlacePicker({
  open,
  current,
  onClose,
  onPick,
}: {
  open: boolean;
  current?: ErrandPlace | null;
  onClose: () => void;
  onPick: (p: ErrandPlace) => void;
}) {
  const [q, setQ] = useState("");
  const [type, setType] = useState<string | undefined>();
  const [results, setResults] = useState<ErrandPlace[]>([]);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<ErrandPlace | null>(null);
  const [adding, setAdding] = useState(false);
  const [custom, setCustom] = useState("");

  // fresh state every time the picker opens, with the current place preselected
  useEffect(() => {
    if (!open) return;
    setQ("");
    setType(undefined);
    setSelected(current ?? null);
    setAdding(false);
    setCustom("");
    setResults([]);
    setLoading(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    const t = setTimeout(
      () => {
        searchPlaces(q.trim(), type)
          .then((r) => {
            if (!cancelled) setResults(r);
          })
          .catch(() => {
            if (!cancelled) setResults([]);
          })
          .finally(() => {
            if (!cancelled) setLoading(false);
          });
      },
      q ? 300 : 0
    );
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [q, type, open]);

  if (!open) return null;

  const typed = q.trim();
  const exact = results.some((r) => r.name.toLowerCase() === typed.toLowerCase());
  const offerTyped = typed.length >= 2 && !exact;

  function pickCustom(name: string) {
    const n = name.trim();
    if (n.length < 2) return;
    setSelected({ name: n });
    setAdding(false);
    setCustom("");
  }

  function onDashedClick() {
    if (offerTyped) pickCustom(typed);
    else setAdding(true);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-stretch justify-center sm:items-center sm:bg-black/40"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Choose a place"
        onClick={(e) => e.stopPropagation()}
        className="flex w-full flex-col bg-white sm:max-h-[85dvh] sm:max-w-lg sm:rounded-3xl"
      >
        <header className="relative flex items-center justify-center px-5 pb-2 pt-6">
          <button
            onClick={onClose}
            aria-label="Back"
            className="absolute left-3 flex h-11 w-11 items-center justify-center rounded-full hover:bg-black/5"
          >
            <ArrowLeft size={22} />
          </button>
          <h2 className="text-base font-bold text-[#0f1a12]">Choose a place</h2>
        </header>

        <div className="px-5">
          <div className="relative mt-3">
            <Search
              size={18}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#0f1a12]/70"
            />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search stores, markets or shops"
              className="h-12 w-full rounded-xl border-[1.5px] border-[#0f1a12] pl-11 pr-4 outline-none placeholder:text-[#0f1a12]/40 focus:border-[#4bd381]"
            />
          </div>

          <div className="-mx-5 mt-3 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {FILTERS.map((f) => (
              <button
                key={f.label}
                onClick={() => {
                  if (f.type === type) return;
                  setResults([]);
                  setLoading(true);
                  setType(f.type);
                }}
                className={`shrink-0 rounded-full px-4 py-2 text-sm transition ${
                  type === f.type
                    ? "bg-[#4bd381] font-semibold text-[#0f1a12]"
                    : "bg-[#efefef] text-[#0f1a12]/80 hover:bg-[#e5e5e5]"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 min-h-0 flex-1 overflow-y-auto px-5 pb-4">
          <h3 className="text-lg font-bold text-[#0f1a12]">{typed ? "Results" : "Near you"}</h3>

          <div role="radiogroup" className="mt-3 space-y-3">
            {selected && !selected.id && (
              <PlaceCard place={selected} selected onSelect={() => {}} />
            )}

            {loading && results.length === 0 ? (
              <div role="status" aria-label="Loading places" className="space-y-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <PlaceSkeleton key={i} />
                ))}
              </div>
            ) : (
              results.map((p) => (
                <PlaceCard
                  key={p.id}
                  place={p}
                  selected={!!selected?.id && selected.id === p.id}
                  onSelect={() => setSelected(p)}
                />
              ))
            )}

            {!loading && results.length === 0 && (
              <p className="py-2 text-sm text-[#0f1a12]/50">
                {typed || type ? "No listed places match." : "No places listed yet."}
              </p>
            )}

            {adding ? (
              <div className="rounded-2xl border-2 border-dashed border-[#bdbdbd] p-3">
                <input
                  autoFocus
                  value={custom}
                  onChange={(e) => setCustom(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && pickCustom(custom)}
                  maxLength={120}
                  placeholder="e.g. Balogun Market, Lagos Island"
                  className="h-12 w-full rounded-xl border-2 border-[#d9d9d9] px-4 outline-none focus:border-[#4bd381]"
                />
                <div className="mt-2 flex justify-end gap-2">
                  <button
                    onClick={() => setAdding(false)}
                    className="rounded-full px-4 py-2 text-sm font-semibold text-[#0f1a12]/60"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => pickCustom(custom)}
                    disabled={custom.trim().length < 2}
                    className="rounded-full bg-[#4bd381] px-5 py-2 text-sm font-bold text-[#0f1a12] disabled:opacity-40"
                  >
                    Add
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={onDashedClick}
                className="flex w-full items-center gap-3 rounded-2xl border-2 border-dashed border-[#bdbdbd] p-3 text-left transition hover:bg-black/[0.02]"
              >
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#4bd381]">
                  <Plus size={22} />
                </span>
                <span className="min-w-0">
                  <span className="block font-bold text-[#0f1a12]">
                    {offerTyped ? `Use “${typed}”` : "Can’t find your place?"}
                  </span>
                  <span className="block text-sm text-[#0f1a12]/60">
                    {offerTyped
                      ? "Not listed. Your runner will find it."
                      : "Add any shop or market by name and area. Your runner will find it."}
                  </span>
                </span>
              </button>
            )}
          </div>
        </div>

        <div className="border-t border-black/5 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4">
          <button
            onClick={() => selected && onPick(selected)}
            disabled={!selected}
            className="w-full rounded-full bg-[#4bd381] py-4 font-bold text-[#0f1a12] transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {selected ? `Select ${selected.name}` : "Choose a place"}
          </button>
        </div>
      </div>
    </div>
  );
}