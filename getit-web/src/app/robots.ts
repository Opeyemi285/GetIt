import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/cart", "/orders", "/profile", "/request", "/onboarding", "/login", "/register"],
      },
    ],
    sitemap: "https://getit.com.ng/sitemap.xml",
  };
}