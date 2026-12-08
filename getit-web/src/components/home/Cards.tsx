/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { formatPrice } from "@/lib/currency";
import type { OftenRequested, Place, Product, Store } from "@/lib/home";
import { ShoppingBasket } from "lucide-react";


function Photo({ src, name, className }: { src?: string; name: string; className: string }) {
  if (!src) {
    return (
      <div className={`flex items-center justify-center bg-black/5 text-3xl font-bold text-black/30 ${className}`}>
        {name.charAt(0).toUpperCase()}
      </div>
    );
  }
  return <img src={src} alt={name} loading="lazy" className={`object-cover ${className}`} />;
}

export function StoreCard({ store }: { store: Store }) {
  return (
    <Link
      href={`/store/${store.id}`}
      className="group block w-60 shrink-0 overflow-hidden rounded-2xl bg-[#fde4c1] transition hover:-translate-y-1 hover:shadow-lg lg:w-auto"
    >
      <Photo src={store.image} name={store.name} className="aspect-[4/3] w-full transition group-hover:scale-[1.03]" />
      <div className="px-3 py-3">
        <p className="text-base font-semibold text-[#0f1a12]">{store.name}</p>
        {store.category && <p className="text-xs text-[#0f1a12]/50">{store.category}</p>}
      </div>
    </Link>
  );
}

export function ProductCard({ product }: { product: Product }) {
  return (
    <Link
      href={product.storeId ? `/store/${product.storeId}?product=${product.id}` : "#"}
      className="group block overflow-hidden rounded-2xl bg-[#c9f2d9] transition hover:-translate-y-1 hover:shadow-lg"
    >
      <div className="overflow-hidden">
        <Photo src={product.image} name={product.name} className="aspect-square w-full transition group-hover:scale-[1.03]" />
      </div>
      <div className="px-3 py-3">
        <p className="line-clamp-2 min-h-[2.5rem] text-base font-semibold leading-tight text-[#0f1a12]">
          {product.name}
        </p>
        <div className="mt-1 flex items-center justify-between gap-2">
          <p className="text-sm font-semibold text-[#0f1a12]/60">
            {formatPrice(product.price, product.currency)}
          </p>
          {product.storeName && (
            <p className="truncate text-xs text-[#0f1a12]/50">{product.storeName}</p>
          )}
        </div>
      </div>
    </Link>
  );
}
function placeHref(p: Place) {
  return p.hasCatalog ? `/store/${p.id}` : `/request/new?place=${p.id}`;
}

export function MarketCard({ place }: { place: Place }) {
  return (
    <Link
      href={placeHref(place)}
      className="block w-60 shrink-0 rounded-2xl bg-[#c9f2d9] p-4 transition hover:-translate-y-1 hover:shadow-lg"
    >
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white">
        <ShoppingBasket size={20} />
      </span>
      <p className="mt-4 text-lg font-bold text-[#0f1a12]">{place.name}</p>
      <p className="mt-1 text-xs text-[#0f1a12]/50">
        Local market{place.etaMinutes ? ` · ${place.etaMinutes} min away` : ""}
      </p>
    </Link>
  );
}

export function PlaceCard({ place }: { place: Place }) {
  return (
    <Link
      href={placeHref(place)}
      className="group block w-60 shrink-0 overflow-hidden rounded-2xl bg-[#fde4c1] transition hover:-translate-y-1 hover:shadow-lg lg:w-72"
    >
      <Photo src={place.image} name={place.name} className="aspect-[3/2] w-full transition group-hover:scale-[1.03]" />
      <p className="px-4 py-3 text-lg font-semibold text-[#0f1a12]">{place.name}</p>
    </Link>
  );
}

export function OftenRequestedCard({ item }: { item: OftenRequested }) {
  return (
    <Link
      href={`/request/new?item=${encodeURIComponent(item.name)}`}
      className="group block overflow-hidden rounded-2xl bg-[#c9f2d9] transition hover:-translate-y-1 hover:shadow-lg"
    >
      <div className="overflow-hidden">
        <Photo src={item.image} name={item.name} className="aspect-square w-full transition group-hover:scale-[1.03]" />
      </div>
      <div className="px-3 py-3">
        <p className="line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-tight text-[#0f1a12]">
          {item.name}
        </p>
        {item.estPrice != null && (
          <p className="mt-1 text-xs font-semibold text-[#0f1a12]/60">
            {formatPrice(item.estPrice, item.currency)}
          </p>
        )}
      </div>
    </Link>
  );
}

export function RecommendedCard({ product }: { product: Product }) {
  return (
    <Link
      href={product.storeId ? `/store/${product.storeId}?product=${product.id}` : "#"}
      className="group block"
    >
      <div className="overflow-hidden rounded-2xl bg-white">
        <Photo src={product.image} name={product.name} className="aspect-square w-full transition group-hover:scale-[1.03]" />
      </div>
      <p className="mt-2 text-base font-semibold text-[#0f1a12]">{product.name}</p>
      <div className="mt-0.5 flex items-center justify-between gap-2 text-sm text-[#0f1a12]/60">
        <span>{formatPrice(product.price, product.currency)}</span>
        {product.storeName && <span className="truncate">{product.storeName}</span>}
      </div>
    </Link>
  );
}