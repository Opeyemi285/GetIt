/* eslint-disable @typescript-eslint/no-explicit-any */
import { api } from "./api";

export type ShopMode = "list" | "live";

export type ErrandPlace = {
  id?: string; // undefined when the buyer typed a name that isn't listed
  name: string;
  placeType?: string;
  etaMinutes?: number;
};

export type Fees = { list: number; live: number };

const PLACE_LABELS: Record<string, string> = {
  supermarket: "Supermarket",
  local_market: "Local market",
  corner_shop: "Corner shop",
  mall: "Mall",
  pharmacy: "Pharmacy",
  fashion: "Fashion",
};

export const placeLabel = (t?: string) => (t ? PLACE_LABELS[t] ?? "Shop" : "Shop");

const toPlace = (p: any): ErrandPlace => ({
  id: p.id,
  name: p.name,
  placeType: p.place_type ?? undefined,
  etaMinutes: p.eta_minutes ?? undefined,
});

export async function searchPlaces(q: string, type?: string) {
  const qs = new URLSearchParams({ q });
  if (type) qs.set("type", type);
  const d = await api<any[]>(`/errands/places?${qs}`);
  return d.map(toPlace);
}

export async function fetchPlace(id: string) {
  const d = await api<any>(`/errands/places/${encodeURIComponent(id)}`);
  return toPlace(d);
}

export async function fetchFees(): Promise<Fees> {
  const d = await api<any>("/errands/fees");
  return { list: Number(d.list), live: Number(d.live) };
}

export type CreateErrandInput = {
  place_id: string | null;
  place_name: string;
  shop_mode: ShopMode;
  budget: number;
  note: string | null;
  delivery_label: string | null;
  delivery_address: string;
  items: { name: string; note: string | null; quantity: number }[];
};

export async function createErrand(input: CreateErrandInput) {
  return api<{ id: string; status: string; amount_held: number }>("/errands", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
}
export type ErrandStatus =
  | "awaiting_payment" | "searching" | "runner_assigned" | "shopping"
  | "on_the_way" | "delivered" | "cancelled" | "refunded";

export type Errand = {
  id: string;
  status: ErrandStatus;
  place_id: string | null;
  place_name: string;
  shop_mode: ShopMode;
  amount_held: number;
  delivery_label: string | null;
  delivery_address: string;
  runner_id: string | null;
  errand_items: { id: string; name: string; quantity: number }[];
  paid_at: string | null;
  created_at: string;
};

export async function fetchErrand(id: string) {
  const d = await api<Errand>(`/errands/${encodeURIComponent(id)}`);
  return { ...d, amount_held: Number(d.amount_held) };
}

export const cancelErrand = (id: string) =>
  api<{ id: string; status: string }>(`/errands/${encodeURIComponent(id)}/cancel`, { method: "POST" });

export const devPayErrand = (id: string) =>
  api<{ id: string; status: string }>(`/errands/${encodeURIComponent(id)}/dev-pay`, { method: "POST" });