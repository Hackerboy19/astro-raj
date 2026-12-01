import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/format";

/** Same rules as the previous site's robots.txt. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/cart", "/checkout", "/order-confirmation", "/account", "/pay", "/unsubscribe", "/api/"] }],
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
