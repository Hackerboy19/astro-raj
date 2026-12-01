export const inr = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: n % 1 === 0 ? 0 : 2 }).format(n);

export const discountPct = (price: number, original?: number) =>
  original && original > price ? Math.round(((original - price) / original) * 100) : 0;

export const cn = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://astroraj.org").replace(/\/$/, "");
export const absoluteUrl = (path = "/") => SITE_URL + (path.startsWith("/") ? path : "/" + path);

/** Split the live site's "## heading / - item" text export into sections. */
export function parseTextBlocks(text: string) {
  return text.split("\n").map((line) => {
    if (line.startsWith("#### ")) return { type: "h4" as const, text: line.slice(5) };
    if (line.startsWith("### ")) return { type: "h3" as const, text: line.slice(4) };
    if (line.startsWith("## ")) return { type: "h2" as const, text: line.slice(3) };
    if (line.startsWith("# ")) return { type: "h1" as const, text: line.slice(2) };
    if (line.startsWith("- ")) return { type: "li" as const, text: line.slice(2) };
    return { type: "p" as const, text: line };
  });
}

/** Digits for a wa.me link: Indian 10-digit mobiles get the 91 country code (wa.me needs the full international number). */
export const waDigits = (phone: unknown) => {
  const d = String(phone ?? "").replace(/\D/g, "").replace(/^0+/, "");
  return d.length === 10 ? `91${d}` : d;
};
