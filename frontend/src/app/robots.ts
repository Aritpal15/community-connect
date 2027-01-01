import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/constants";

export default function robots(): MetadataRoute.Robots {
  const base = SITE_URL.replace(/\/$/, "");
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/projects", "/privacy", "/terms", "/login", "/signup"],
        disallow: ["/applications", "/settings", "/organize", "/admin"],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
