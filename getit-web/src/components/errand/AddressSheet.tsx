"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";

export type Address = { label: string; text: string };

export default function AddressSheet({
  open,
  initial,
  onClose,
  onSave,
}: {
  open: boolean;
  initial: Address | null;
  onClose: () => void;
  onSave: (a: Address) => void;
}) {
  const [label, setLabel] = useState("Home");
  const [text, setText] = useState("");

  useEffect(() => {
    if (open) {
      setLabel(initial?.label || "Home");
      setText(initial?.text || "");
    }
  }, [open, initial]);

  if (!open) return null;
  const valid = text.trim().length >= 3;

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
        className="w-full rounded-t-3xl bg-white p-5 sm:max-w-lg sm:rounded-3xl"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#0f1a12]">Deliver to</h2>
          <button
            onClick={onClose}
            aria-label="Close"
            className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-black/5"
          >
            <X size={20} />
          </button>
        </div>

        <label className="mt-4 block text-sm font-semibold text-[#0f1a12]">Label</label>
        <input
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          maxLength={40}
          placeholder="Home, Hostel, Office"
          className="mt-1 h-12 w-full rounded-xl border-2 border-[#d9d9d9] px-4 outline-none focus:border-[#4bd381]"
        />

        <label className="mt-4 block text-sm font-semibold text-[#0f1a12]">Address</label>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={300}
          rows={3}
          placeholder="e.g. 45 Ikeja street, Lagos"
          className="mt-1 w-full resize-none rounded-xl border-2 border-[#d9d9d9] px-4 py-3 outline-none focus:border-[#4bd381]"
        />

        <button
          disabled={!valid}
          onClick={() => onSave({ label: label.trim(), text: text.trim() })}
          className="mt-5 w-full rounded-full bg-[#4bd381] py-4 font-bold text-[#0f1a12] transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Save address
        </button>
      </div>
    </div>
  );
}