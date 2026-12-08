"use client";

import { useEffect, useState } from "react";
import { Search, Store, X } from "lucide-react";
import { placeLabel, searchPlaces, type ErrandPlace } from "@/lib/errands";

export default function PlacePicker({
  open,
  onClose,
  onPick,
}: {
  open: boolean;
  onClose: () => void;
  onPick: (p: ErrandPlace) => void;
}) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<ErrandPlace[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    const t = setTimeout(
      () => {
        searchPlaces(q.trim())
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
  }, [q, open]);

  if (!open) return null;

  const typed = q.trim();
  const exact = results.some((r) => r.name.toLowerCase() === typed.toLowerCase());

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Choose a place"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[85dvh] w-full flex-col rounded-t-3xl bg-white p-5 sm:max-w-lg sm:rounded-3xl"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#0f1a12]">Where should your runner go?</h2>
          <button
            onClick={onClose}
            aria-label="Close"
            className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-black/5"
          >
            <X size={20} />
          </button>
        </div>

        <div className="relative mt-4">
          <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#0f1a12]/50" />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search or type a shop or market name"
            className="h-12 w-full rounded-xl border-2 border-[#d9d9d9] pl-11 pr-4 outline-none focus:border-[#4bd381]"
          />
        </div>

        <ul className="mt-3 flex-1 space-y-1 overflow-y-auto">
          {typed.length >= 2 && !exact && (
            <li>
              <button
                onClick={() => onPick({ name: typed })}
                className="flex w-full items-center gap-3 rounded-xl p-3 text-left hover:bg-black/5"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#c9f2d9]">
                  <Search size={18} />
                </span>
                <span className="min-w-0">
                  <span className="block truncate font-semibold">Use &ldquo;{typed}&rdquo;</span>
                  <span className="block text-xs text-[#0f1a12]/50">
                    Not listed, your runner will find it
                  </span>
                </span>
              </button>
            </li>
          )}

          {results.map((p) => (
            <li key={p.id}>
              <button
                onClick={() => onPick(p)}
                className="flex w-full items-center gap-3 rounded-xl p-3 text-left hover:bg-black/5"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#fde4c1]">
                  <Store size={18} />
                </span>
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{p.name}</span>
                  <span className="block text-xs text-[#0f1a12]/50">
                    {placeLabel(p.placeType)}
                    {p.etaMinutes ? ` · ${p.etaMinutes} min away` : ""}
                  </span>
                </span>
              </button>
            </li>
          ))}

          {!loading && results.length === 0 && typed.length < 2 && (
            <li className="p-3 text-sm text-[#0f1a12]/50">No places listed yet. Type a name above.</li>
          )}
        </ul>
      </div>
    </div>
  );
}