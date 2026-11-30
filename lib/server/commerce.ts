import "server-only";
import { getCourse, getProduct } from "@/lib/content";
import { db } from "./db";

/**
 * Shipping policy is intentionally configurable — the previous site did not publish shipping fees.
 *   DOMESTIC_SHIPPING_INR   flat fee for India (default 0)
 *   INTERNATIONAL_SHIPPING  "quote" (default): non-India orders with physical items are accepted as a
 *                           request and the team confirms courier cost before payment.
 */
export const shippingConfig = () => ({
  domestic: Number(process.env.DOMESTIC_SHIPPING_INR ?? 0) || 0,
  international: (process.env.INTERNATIONAL_SHIPPING ?? "quote") as "quote",
});

export const isIndia = (country?: string) => !country || /^(india|in|bharat)$/i.test(country.trim());

type Override = { slug: string; price: string | null; in_stock: boolean | null };

export async function productOverrides(): Promise<Map<string, Override>> {
  const sql = db();
  if (!sql) return new Map();
  try {
    const rows = await sql<Override[]>`select slug, price, in_stock from product_overrides`;
    return new Map(rows.map((r) => [r.slug, r]));
  } catch { return new Map(); }
}

export type PricedLine = { kind: "product" | "course"; slug: string; name: string; unitPrice: number; qty: number };

/** Re-prices a cart from the catalogue (+ admin overrides). Never trusts client prices. */
export async function priceCart(items: { kind: "product" | "course"; slug: string; qty: number }[]) {
  const overrides = await productOverrides();
  const lines: PricedLine[] = [];
  const problems: string[] = [];
  for (const it of items) {
    if (it.kind === "product") {
      const p = getProduct(it.slug);
      if (!p) { problems.push(`Unknown product ${it.slug}`); continue; }
      const o = overrides.get(p.slug);
      const inStock = o?.in_stock ?? p.inStock;
      if (!inStock) { problems.push(`${p.name} is currently unavailable`); continue; }
      lines.push({ kind: "product", slug: p.slug, name: p.name, unitPrice: o?.price != null ? Number(o.price) : p.price, qty: it.qty });
    } else {
      const c = getCourse(it.slug);
      if (!c) { problems.push(`Unknown course ${it.slug}`); continue; }
      lines.push({ kind: "course", slug: c.slug, name: c.title, unitPrice: c.price, qty: 1 });
    }
  }
  const subtotal = round2(lines.reduce((a, l) => a + l.unitPrice * l.qty, 0));
  return { lines, problems, subtotal, hasPhysical: lines.some((l) => l.kind === "product") };
}

export async function applyCoupon(code: string | undefined, lines: PricedLine[], subtotal: number) {
  if (!code) return { discount: 0, code: null as string | null, message: "" };
  const sql = db();
  if (!sql) return { discount: 0, code: null, message: "Coupons are not available right now" };
  const [c] = await sql<{ code: string; type: "percent" | "flat"; value: string; applies_to: string; min_amount: string; max_uses: number | null; used_count: number; active: boolean; expires_at: Date | null }[]>`
    select * from coupons where code = ${code.toUpperCase()} limit 1`;
  if (!c || !c.active) return { discount: 0, code: null, message: "This coupon code is not valid" };
  if (c.expires_at && c.expires_at.getTime() < Date.now()) return { discount: 0, code: null, message: "This coupon has expired" };
  if (c.max_uses != null && c.used_count >= c.max_uses) return { discount: 0, code: null, message: "This coupon has reached its usage limit" };
  const eligible = lines.filter((l) => c.applies_to === "all" || (c.applies_to === "products" ? l.kind === "product" : l.kind === "course"));
  const base = eligible.reduce((a, l) => a + l.unitPrice * l.qty, 0);
  if (base <= 0) return { discount: 0, code: null, message: "This coupon does not apply to the items in your cart" };
  if (subtotal < Number(c.min_amount)) return { discount: 0, code: null, message: `Minimum order of ₹${Number(c.min_amount)} required` };
  const discount = round2(Math.min(base, c.type === "percent" ? (base * Number(c.value)) / 100 : Number(c.value)));
  return { discount, code: c.code, message: "Coupon applied" };
}

export const round2 = (n: number) => Math.round(n * 100) / 100;

/** Storefront view of the catalogue with admin price/stock overrides applied (ISR-refreshed). */
export async function applyOverrides<T extends { slug: string; price: number; inStock: boolean }>(list: T[]): Promise<T[]> {
  const o = await productOverrides();
  if (!o.size) return list;
  return list.map((p) => {
    const x = o.get(p.slug);
    return x ? { ...p, price: x.price != null ? Number(x.price) : p.price, inStock: x.in_stock ?? p.inStock } : p;
  });
}
