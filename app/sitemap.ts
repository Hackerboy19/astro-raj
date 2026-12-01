import type { MetadataRoute } from "next";
import { CATEGORY_PAGES, courses, products, services } from "@/lib/content";
import { absoluteUrl } from "@/lib/format";

/** Mirrors every URL indexed by the previous site (data/live/sitemap-urls.json) — no URL was dropped. */
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const statics: [string, number, MetadataRoute.Sitemap[number]["changeFrequency"]][] = [
    ["/", 1, "daily"], ["/about", 0.8, "monthly"], ["/services", 0.9, "weekly"], ["/kundli", 0.9, "monthly"], ["/courses", 0.8, "weekly"],
    ["/book-consultation", 0.9, "monthly"], ["/shop", 0.9, "daily"], ["/contact", 0.7, "yearly"], ["/reports", 0.85, "monthly"], ["/faq", 0.6, "monthly"],
    ["/privacy-policy", 0.3, "yearly"], ["/terms-and-conditions", 0.3, "yearly"], ["/refund-policy", 0.3, "yearly"], ["/disclaimer", 0.3, "yearly"],
  ];
  return [
    ...statics.map(([p, priority, changeFrequency]) => ({ url: absoluteUrl(p), lastModified: now, priority, changeFrequency })),
    ...CATEGORY_PAGES.map((c) => ({ url: absoluteUrl(`/services/${c.slug}`), lastModified: now, priority: 0.85, changeFrequency: "weekly" as const })),
    ...services.map((s) => ({ url: absoluteUrl(`/services/${s.slug}`), lastModified: now, priority: 0.8, changeFrequency: "weekly" as const, images: [absoluteUrl(s.image)] })),
    ...products.map((p) => ({ url: absoluteUrl(`/shop/${p.slug}`), lastModified: now, priority: 0.7, changeFrequency: "weekly" as const, images: p.images.slice(0, 1).map((i) => absoluteUrl(i)) })),
    ...courses.map((c) => ({ url: absoluteUrl(`/courses/${c.slug}`), lastModified: now, priority: 0.75, changeFrequency: "weekly" as const, images: [absoluteUrl(c.image)] })),
  ];
}
