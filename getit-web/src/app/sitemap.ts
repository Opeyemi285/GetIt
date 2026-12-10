import type { MetadataRoute } from "next";

export const dynamic = "force-dynamic";

const SITE = "https://getit.com.ng";
const API = process.env.NEXT_PUBLIC_API_URL; // use the same variable name as in lib/api.ts

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: MetadataRoute.Sitemap = [
    { url: `${SITE}/home`, changeFrequency: "daily", priority: 1 },
  ];

  let storeIds: string[] = [];
  try {
    if (!API) throw new Error("API base URL env var is not set");
    const res = await fetch(`${API}/home/sitemap/stores`, { cache: "no-store" });
    if (!res.ok) throw new Error(`Store list returned ${res.status}`);
    storeIds = await res.json();
  } catch (e) {
    console.error("sitemap: could not load stores:", e);
  }

  const stores: MetadataRoute.Sitemap = storeIds.map((id) => ({
    url: `${SITE}/store/${id}`,
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  return [...pages, ...stores];
}