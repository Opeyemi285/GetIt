import type { MetadataRoute } from "next";

const SITE = "https://getit.com.ng";
const API = process.env.NEXT_PUBLIC_API_URL; // your FastAPI base URL, use whatever env name you already have

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: MetadataRoute.Sitemap = [
    { url: `${SITE}/home`, changeFrequency: "daily", priority: 1 },
  ];

  let storeIds: string[] = [];
  try {
    const res = await fetch(`${API}/home/sitemap/stores`, { next: { revalidate: 3600 } });
    if (res.ok) storeIds = await res.json();
  } catch {
    // if the API is down, still serve the static pages
  }

  const stores: MetadataRoute.Sitemap = storeIds.map((id) => ({
    url: `${SITE}/store/${id}`,
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  return [...pages, ...stores];
}