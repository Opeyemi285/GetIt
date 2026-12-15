"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2, X } from "lucide-react";
import {
  deleteAddress,
  fetchAddresses,
  saveAddress,
  updateAddress,
  type SavedAddress,
} from "@/lib/addresses";

export type Address = { id?: string; label: string; text: string };

const PRESETS = ["Home", "Work", "Other"];
const toAddress = (a: SavedAddress): Address => ({ id: a.id, label: a.label, text: a.address });

export default function AddressSheet({
  open,
  selectedId,
  onClose,
  onSelect,
  onDeleted,
}: {
  open: boolean;
  selectedId?: string | null;
  onClose: () => void;
  onSelect: (a: Address) => void;
  onDeleted?: (id: string) => void;
}) {
  const [list, setList] = useState<SavedAddress[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);
  const [preset, setPreset] = useState("Home");
  const [custom, setCustom] = useState("");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError("");
    setAdding(false);
    setPreset("Home");
    setCustom("");
    setText("");
    setBusy(false);
    setLoading(true);
    fetchAddresses()
      .then((l) => {
        setList(l);
        if (l.length === 0) setAdding(true);
      })
      .catch(() => setError("Could not load your saved addresses."))
      .finally(() => setLoading(false));
  }, [open]);

  if (!open) return null;

  const label = preset === "Other" ? custom.trim() : preset;
  const valid = text.trim().length >= 3 && label.length > 0;

  async function add() {
    if (!valid || busy) return;
    setBusy(true);
    setError("");
    try {
      const a = await saveAddress({ label, address: text.trim() });
      onSelect(toAddress(a));
    } catch (e) {
      setError((e as Error).message || "Could not save the address.");
      setBusy(false);
    }
  }

  async function makeDefault(id: string) {
    setError("");
    try {
      await updateAddress(id, { make_default: true });
      setList(await fetchAddresses());
    } catch {
      setError("Could not update your default address.");
    }
  }

  async function remove(id: string) {
    if (!window.confirm("Delete this address?")) return;
    setError("");
    try {
      await deleteAddress(id);
      const l = await fetchAddresses();
      setList(l);
      onDeleted?.(id);
      if (l.length === 0) setAdding(true);
    } catch {
      setError("Could not delete the address.");
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Delivery address"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[85dvh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 sm:max-w-lg sm:rounded-3xl"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#0f1a12]">Deliver to</h2>
          <button
            onClick={onClose}
            aria-label="Close"
            className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-black/5"
          >
            <X size={20} />
          </button>
        </div>

        {loading && (
          <div className="mt-4 space-y-2" role="status" aria-label="Loading addresses">
            {[0, 1].map((i) => (
              <div key={i} className="h-16 animate-pulse rounded-2xl bg-black/5" />
            ))}
          </div>
        )}

        {!loading && list.length > 0 && (
          <ul className="mt-4 space-y-2">
            {list.map((a) => {
              const selected = a.id === selectedId;
              return (
                <li
                  key={a.id}
                  className={`flex items-center gap-1 rounded-2xl border-2 p-2 pl-3 ${
                    selected ? "border-[#4bd381] bg-[#e6f7ec]" : "border-black/10"
                  }`}
                >
                  <button onClick={() => onSelect(toAddress(a))} className="min-w-0 flex-1 py-1 text-left">
                    <span className="flex items-center gap-2">
                      <span className="font-bold text-[#0f1a12]">{a.label}</span>
                      {a.is_default && (
                        <span className="rounded-full bg-[#fde4c1] px-2 py-0.5 text-[10px] font-bold">
                          DEFAULT
                        </span>
                      )}
                    </span>
                    <span className="mt-0.5 block truncate text-sm text-[#0f1a12]/60">{a.address}</span>
                  </button>
                  {!a.is_default && (
                    <button
                      onClick={() => makeDefault(a.id)}
                      className="shrink-0 px-2 py-2 text-xs font-bold text-[#1f9d55]"
                    >
                      Make default
                    </button>
                  )}
                  <button
                    onClick={() => remove(a.id)}
                    aria-label={`Delete ${a.label}`}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#0f1a12]/50 hover:bg-black/5"
                  >
                    <Trash2 size={18} />
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        {!loading && !adding && (
          <button
            onClick={() => setAdding(true)}
            className="mt-3 flex w-full items-center gap-3 rounded-2xl border-2 border-dashed border-[#bdbdbd] p-3 text-left font-bold text-[#0f1a12]"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#4bd381]">
              <Plus size={18} />
            </span>
            Add a new address
          </button>
        )}

        {!loading && adding && (
          <div className="mt-4">
            <p className="text-sm font-semibold text-[#0f1a12]">Label</p>
            <div className="mt-2 flex gap-2">
              {PRESETS.map((p) => (
                <button
                  key={p}
                  onClick={() => setPreset(p)}
                  className={`rounded-full px-4 py-2 text-sm transition ${
                    preset === p
                      ? "bg-[#4bd381] font-semibold text-[#0f1a12]"
                      : "bg-[#efefef] text-[#0f1a12]/80"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
            {preset === "Other" && (
              <input
                value={custom}
                onChange={(e) => setCustom(e.target.value)}
                maxLength={40}
                placeholder="e.g. Mum's place"
                className="mt-2 h-12 w-full rounded-xl border-2 border-[#d9d9d9] px-4 outline-none focus:border-[#4bd381]"
              />
            )}

            <p className="mt-4 text-sm font-semibold text-[#0f1a12]">Address</p>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={300}
              rows={3}
              placeholder="e.g. 45 Ikeja street, Lagos"
              className="mt-2 w-full resize-none rounded-xl border-2 border-[#d9d9d9] px-4 py-3 outline-none focus:border-[#4bd381]"
            />

            <button
              disabled={!valid || busy}
              onClick={add}
              className="mt-4 w-full rounded-full bg-[#4bd381] py-4 font-bold text-[#0f1a12] transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy ? "Saving..." : "Save and use this address"}
            </button>
          </div>
        )}

        {error && (
          <p role="alert" className="mt-3 text-sm text-red-600">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}