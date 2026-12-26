/* eslint-disable @typescript-eslint/no-explicit-any */
import { api, ApiError } from "./api";
import type { CartItem } from "./cart";

export type PaymentMethod = "card" | "cash";

function groupByStore(items: CartItem[]) {
  const map = new Map<string, CartItem[]>();
  for (const i of items) {
    const storeId = i.product.storeId;
    if (!storeId) {
      throw new Error("An item in your cart is missing its store. Remove it and add it again.");
    }
    const list = map.get(storeId);
    if (list) list.push(i);
    else map.set(storeId, [i]);
  }
  return Array.from(map, ([storeId, list]) => ({ storeId, items: list }));
}

// one POST /orders per store, in order. Stops at the first failure.
export async function placeOrders(input: {
  items: CartItem[];
  address: string;
  notes: string;
  payment: PaymentMethod;
}) {
  const placedItemIds: string[] = [];
  const orderIds: string[] = [];
  let orderCount = 0;

  for (const g of groupByStore(input.items)) {
    try {
      const created = await api<{ id: string }>("/orders", {
        method: "POST",
        body: JSON.stringify({
          store_id: g.storeId,
          items: g.items.map((i) => ({
            product_id: i.product.id,
            name: i.product.title,
            qty: i.quantity,
            unit: i.size ?? null,
            price: i.product.price,
            image_url: i.product.image ?? null,
          })),
          delivery_address: input.address,
          delivery_notes: input.notes || null,
          payment_method: input.payment,
        }),
      });
      orderIds.push(created.id);
      orderCount++;
      placedItemIds.push(...g.items.map((i) => i.cartItemId));
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) throw e; // page sends them to sign in
      const msg = (e as Error).message || "Could not place the order.";
      return {
        placedItemIds,
        orderIds,
        orderCount,
        error:
          orderCount > 0
            ? `Some items could not be ordered (${msg}). The rest of your cart is still here.`
            : msg,
      };
    }
  }

  return { placedItemIds, orderIds, orderCount, error: null as string | null };
}
export type OrderItem = {
  id: string;
  name: string;
  qty: number;
  unit?: string;
  price: number;
  image?: string;
};

export type Order = {
  id: string;
  kind?: "order" | "errand";
  storeName: string;
  storeLogo?: string;
  date: string;
  status: string;
  total: number;
  deliveryAddress?: string;
  paidAt?: string;
  items: OrderItem[];
  // not sent by the backend yet, the page shows it once it exists
  runner?: { name: string; photo?: string; rating?: number; reviews?: number };
};

export const isActiveOrder = (order: Order) =>
  ["awaiting payment", "in progress", "finding runner", "runner assigned", "shopping", "on the way"].includes(
    order.status.toLowerCase()
  );

export async function fetchCatalogOrder(id: string): Promise<Order | null> {
  const rows = await api<any[]>("/orders");
  const o = rows.find((row) => row.id === id);
  if (!o) return null;
  return {
    id: o.id, kind: "order", storeName: o.storeName || "Store", storeLogo: o.storeLogo || undefined,
    date: o.date, status: catalogStatusLabel(o.status), total: Number(o.total ?? 0),
    deliveryAddress: o.delivery_address || undefined, paidAt: o.paid_at || undefined,
    items: (o.items ?? []).map((i: any): OrderItem => ({
      id: i.id, name: i.name, qty: i.qty, unit: i.unit || undefined,
      price: Number(i.price), image: i.image || undefined,
    })),
  };
}

const STATUS_LABELS: Record<string, string> = {
  awaiting_payment: "Awaiting payment",
  in_progress: "In Progress",
  searching: "Finding runner",
  runner_assigned: "Runner assigned",
  shopping: "Shopping",
  on_the_way: "On the way",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

const statusLabel = (s: string) =>
  STATUS_LABELS[s] ??
  (s.includes("_") ? s.charAt(0).toUpperCase() + s.slice(1).replace(/_/g, " ") : s);

// Older catalog orders used in_progress immediately after payment.
const catalogStatusLabel = (s: string) => {
  if (s === "in_progress" || s === "searching") return "Finding runner";
  if (["runner_assigned", "shopping", "on_the_way"].includes(s)) return "In Progress";
  return statusLabel(s);
};

export async function fetchOrders(): Promise<Order[]> {
  const [rows, errandRows] = await Promise.all([
    api<any[]>("/orders"),
    // a failing errands call should not hide normal orders (but a 401 still logs out)
    api<any[]>("/errands").catch((e) => {
      if (e instanceof ApiError && e.status === 401) throw e;
      return [] as any[];
    }),
  ]);

  const orders: Order[] = rows.map((o) => ({
    id: o.id,
    kind: "order",
    storeName: o.storeName || "Store",
    storeLogo: o.storeLogo || undefined,
    date: o.date,
    status: catalogStatusLabel(o.status),
    total: Number(o.total ?? 0),
    items: (o.items ?? []).map(
      (i: any): OrderItem => ({
        id: i.id,
        name: i.name,
        qty: i.qty,
        unit: i.unit || undefined,
        price: Number(i.price),
        image: i.image || undefined,
      })
    ),
    runner: o.runner
      ? {
          name: o.runner.name,
          photo: o.runner.photo || undefined,
          rating: o.runner.rating,
          reviews: o.runner.reviews,
        }
      : undefined,
  }));

  const errands: Order[] = errandRows.map((e) => ({
    id: e.id,
    kind: "errand",
    storeName: e.place_name,
    date: e.created_at,
    status: STATUS_LABELS[e.status] ?? e.status,
    total: Number(e.amount_held ?? 0),
    items: (e.errand_items ?? []).map(
      (i: any): OrderItem => ({ id: i.id, name: i.name, qty: i.quantity, price: 0 })
    ),
  }));

  return [...orders, ...errands].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );
}
