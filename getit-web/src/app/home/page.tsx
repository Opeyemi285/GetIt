"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Pill, Plus, Search, ShieldCheck, Shirt, ShoppingBag,
  ShoppingBasket, ShoppingCart, Store, Video,
} from "lucide-react";
import GlassNav from "@/components/GlassNav";
import {
  MarketCard, OftenRequestedCard, PlaceCard, RecommendedCard,
} from "@/components/home/Cards";
import {
  fetchCartCount, fetchHomeFeed,
  type OftenRequested, type Place, type Product,
} from "@/lib/home";
import { AUTH_ENTRY, isLoggedIn, setNext } from "@/lib/session";

const PLACE_TILES = [
  { type: "supermarket", label: "Supermarkets", Icon: ShoppingCart },
  { type: "local_market", label: "Local markets", Icon: ShoppingBasket },
  { type: "corner_shop", label: "Corner shops", Icon: Store },
  { type: "mall", label: "Malls", Icon: ShoppingBag },
  { type: "pharmacy", label: "Pharmacies", Icon: Pill },
  { type: "fashion", label: "Fashion", Icon: Shirt },
] as const;

function Skeleton({ className }: { className: string }) {
  return <div className={`animate-pulse rounded-2xl bg-black/5 ${className}`} />;
}

const rowScroll =
  "flex gap-4 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden";

export default function Home() {
  const router = useRouter();
  const [greeting, setGreeting] = useState("Hello!");
  const [markets, setMarkets] = useState<Place[]>([]);
  const [stores, setStores] = useState<Place[]>([]);
  const [often, setOften] = useState<OftenRequested[]>([]);
  const [recommended, setRecommended] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [cartCount, setCartCount] = useState(0);
  const [fabCollapsed, setFabCollapsed] = useState(false);

  // Collapse on scroll down and expand on scroll up.
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (y > last && y > 80) setFabCollapsed(true);
      if (y < last || y <= 80) setFabCollapsed(false);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const h = new Date().getHours();
    setGreeting(h < 12 ? "Good Morning!" : h < 17 ? "Good Afternoon!" : "Good Evening!");
  }, []);

  useEffect(() => {
    if (!isLoggedIn()) return;
    fetchCartCount().then(setCartCount).catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    fetchHomeFeed()
      .then((d) => {
        if (cancelled) return;
        setMarkets(d.markets);
        setStores(d.stores);
        setOften(d.oftenRequested);
        setRecommended(d.recommended);
      })
      .catch(() => {
        if (!cancelled) setError("Failed to load data. Try again.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  // pages that need an account send guests to login, then back here
  function go(path: string) {
    if (!isLoggedIn()) {
      setNext(path);
      router.push(AUTH_ENTRY);
      return;
    }
    router.push(path);
  }

  return (
    <div className="min-h-dvh bg-[#fafaf9] text-[#0f1a12]">
      <main className="mx-auto w-full max-w-7xl px-5 pb-44 pt-8 lg:px-10 lg:pt-12">
        {/* Header */}
        <header className="flex items-center justify-between">
          <h1 className="text-2xl font-extrabold text-[#0f1a12] lg:text-4xl">{greeting}</h1>
          <button
            onClick={() => go("/cart")}
            aria-label="Cart"
            className="relative flex h-12 w-12 items-center justify-center rounded-full transition hover:bg-black/5"
          >
            <ShoppingCart color="#000" strokeWidth={2.75} />
            {cartCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#4bd381] px-1 text-xs font-bold text-[#0f1a12]">
                {cartCount}
              </span>
            )}
          </button>
        </header>

        {/* Hero */}
        <section className="mt-6 rounded-3xl bg-[#fde4c1] p-5 sm:p-6 lg:p-10">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#0f1a12]">
            <ShieldCheck size={14} className="text-[#2fbf71]" /> Verified runners
          </span>
          <h2 className="mt-4 text-3xl font-extrabold text-[#0f1a12] lg:text-5xl">
            Too busy to shop?
          </h2>
          <p className="mt-2 max-w-xl text-base text-[#0f1a12]/60 lg:text-lg">
            Any mall, local market or neighbourhood shop. Your runner goes and shops for you.
          </p>
          <div
            className="mt-6 flex w-full items-stretch gap-[0.6em]"
            style={{ fontSize: "clamp(11px, 3.2vw, 16px)" }}
          >
            <button
              onClick={() => go("/request/new")}
              className="inline-flex flex-auto items-center justify-center gap-[0.45em] whitespace-nowrap rounded-full bg-[#2fbf71] px-[1.1em] py-[0.85em] font-bold text-white transition hover:brightness-105 active:scale-95 sm:flex-none"
            >
              <Plus size="1.15em" strokeWidth={3} className="shrink-0" /> Start an errand
            </button>

            <button
              onClick={() => go("/request/new?live=1")}
              className="inline-flex flex-auto items-center justify-center gap-[0.45em] whitespace-nowrap rounded-full border-2 border-[#0f1a12] bg-white px-[1em] py-[calc(0.85em-2px)] font-bold text-[#0f1a12] transition hover:bg-black/5 active:scale-95 sm:flex-none"
            >
              <Video size="1.15em" className="shrink-0" /> Live
              <span className="rounded-full bg-[#fde4c1] px-[0.5em] py-[0.15em] text-[0.62em] font-bold tracking-wide">
                PLUS
              </span>
            </button>
          </div>
        </section>

        {/* Search */}
        <Link
          href="/search"
          className="mt-6 flex h-[52px] w-full items-center gap-3 rounded-xl border-2 border-[#d9d9d9] bg-white px-4 text-base text-[#0f1a12]/40 transition hover:border-[#4bd381] lg:max-w-2xl"
        >
          <Search size={20} className="text-[#0f1a12]/50" />
          Search for store or items
        </Link>

        {/* Place types */}
        <section className="mt-8">
          <h2 className="text-xl font-bold text-[#0f1a12] lg:text-2xl">Where should your runner go?</h2>
          <div className="mt-4 grid grid-cols-3 gap-3 lg:grid-cols-6 lg:gap-4">
            {PLACE_TILES.map(({ type, label, Icon }) => (
              <Link
                key={type}
                href={`/places?type=${type}`}
                className="flex flex-col items-center gap-2 rounded-2xl bg-[#fde4c1] px-2 py-4 text-center transition hover:-translate-y-1 hover:shadow-lg"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white">
                  <Icon size={20} />
                </span>
                <span className="text-sm font-semibold text-[#0f1a12]">{label}</span>
              </Link>
            ))}
          </div>
        </section>

        {error && (
          <div className="mt-10 rounded-2xl bg-red-50 p-5 text-red-600">
            <p>{error}</p>
            <button onClick={() => setAttempt((a) => a + 1)} className="mt-2 font-semibold underline">
              Retry
            </button>
          </div>
        )}

        {/* Local markets */}
        {(loading || markets.length > 0) && (
          <section className="mt-10">
            <h2 className="text-xl font-bold text-[#0f1a12] lg:text-2xl">Local markets near you</h2>
            <div className={`mt-4 ${rowScroll}`}>
              {loading
                ? Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-32 w-60 shrink-0" />)
                : markets.map((m) => <MarketCard key={m.id} place={m} />)}
            </div>
          </section>
        )}

        {/* Stores & supermarkets */}
        {(loading || stores.length > 0) && (
          <section className="mt-10">
            <h2 className="text-xl font-bold text-[#0f1a12] lg:text-2xl">Stores &amp; supermarkets</h2>
            <div className={`mt-4 ${rowScroll}`}>
              {loading
                ? Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-48 w-60 shrink-0" />)
                : stores.map((s) => <PlaceCard key={s.id} place={s} />)}
            </div>
          </section>
        )}

        {/* Often requested: two rows, scrolls sideways */}
        {(loading || often.length > 0) && (
          <section className="mt-10">
            <h2 className="text-xl font-bold text-[#0f1a12] lg:text-2xl">Often requested</h2>
            <div className="mt-4 grid auto-cols-[10rem] grid-flow-col grid-rows-2 gap-3 overflow-x-auto pb-2 lg:auto-cols-[12rem] lg:gap-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {loading
                ? Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-56" />)
                : often.map((o) => <OftenRequestedCard key={o.id} item={o} />)}
            </div>
          </section>
        )}

        {/* Recommended */}
        {(loading || recommended.length > 0) && (
          <section className="mt-10">
            <h2 className="text-xl font-bold text-[#0f1a12] lg:text-2xl">Recommended for you</h2>
            <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-6 xl:grid-cols-5">
              {loading
                ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-60" />)
                : recommended.map((p) => <RecommendedCard key={p.id} product={p} />)}
            </div>
          </section>
        )}
      </main>

      {/* New Errand button */}
      <button
        onClick={() => go("/request/new")}
        aria-label="New Errand"
        className="group fixed bottom-28 right-5 z-30 flex items-center rounded-full bg-[#2fbf71] px-4 py-4 font-bold text-white shadow-lg transition hover:brightness-105 active:scale-95 lg:bottom-32 lg:right-10"
      >
        <Plus size={20} strokeWidth={3} className="shrink-0" />
        <span
          className={`overflow-hidden whitespace-nowrap transition-all duration-300 ${
            fabCollapsed
              ? "ml-0 max-w-0 opacity-0 group-hover:ml-2 group-hover:max-w-[10rem] group-hover:opacity-100 group-focus-visible:ml-2 group-focus-visible:max-w-[10rem] group-focus-visible:opacity-100"
              : "ml-2 max-w-[10rem] opacity-100"
          }`}
        >
          New Errand
        </span>
      </button>

      <GlassNav />
    </div>
  );
}
