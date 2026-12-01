import "server-only";
import { getCourse, getProduct } from "@/lib/content";
import { resolvePrice, stockOverride, stockQty, supportedCurrencies } from "./prices";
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

export type PricedLine = { kind: "product" | "course"; slug: string; name: string; unitPrice: number; qty: number };

/** Re-prices a cart from the catalogue + admin price list. Never trusts client prices.
 *  An order is charged in one currency: if any item is not priced in the requested currency, the whole order uses INR. */
export async function priceCart(items: { kind: "product" | "course"; slug: string; qty: number }[], requested = "INR") {
  let currency = supportedCurrencies().includes(requested) ? requested : "INR";
  const attempt = async (ccy: string) => {
    const lines: PricedLine[] = [], problems: string[] = [];
    let missing = false;
    for (const it of items) {
      if (it.kind === "product") {
        const p = getProduct(it.slug);
        if (!p) { problems.push(`Unknown product ${it.slug}`); continue; }
        const inStock = (await stockOverride(p.slug)) ?? p.inStock;
        if (!inStock) { problems.push(`${p.name} is currently unavailable`); continue; }
        const left = await stockQty(p.slug);
        if (left != null && it.qty > left) { problems.push(`Only ${left} × ${p.name} left in stock`); continue; }
        const pr = await resolvePrice(`product:${p.slug}`, ccy);
        if (!pr) { missing = true; continue; }
        lines.push({ kind: "product", slug: p.slug, name: p.name, unitPrice: pr.amount, qty: it.qty });
      } else {
        const c = getCourse(it.slug);
        if (!c) { problems.push(`Unknown course ${it.slug}`); continue; }
        const pr = await resolvePrice(`course:${c.slug}`, ccy);
        if (!pr) { missing = true; continue; }
        lines.push({ kind: "course", slug: c.slug, name: c.title, unitPrice: pr.amount, qty: 1 });
      }
    }
    return { lines, problems, missing };
  };
  let r = await attempt(currency);
  const currencyFallback = r.missing && currency !== "INR";
  if (r.missing) { currency = "INR"; r = await attempt("INR"); }
  const subtotal = round2(r.lines.reduce((a, l) => a + l.unitPrice * l.qty, 0));
  return { lines: r.lines, problems: r.problems, subtotal, hasPhysical: r.lines.some((l) => l.kind === "product"), currency, currencyFallback };
}

export async function applyCoupon(code: string | undefined, lines: PricedLine[], subtotal: number, currency = "INR") {
  if (!code) return { discount: 0, code: null as string | null, message: "", referrer: null as string | null };
  const sql = db();
  if (!sql) return { discount: 0, code: null, message: "Coupons are not available right now", referrer: null };
  const [c] = await sql<{ code: string; type: "percent" | "flat"; value: string; applies_to: string; min_amount: string; max_uses: number | null; used_count: number; active: boolean; expires_at: Date | null; referrer_email: string | null }[]>`
    select * from coupons where code = ${code.toUpperCase()} limit 1`;
  const no = (message: string) => ({ discount: 0, code: null, message, referrer: null });
  if (!c || !c.active) return no("This coupon code is not valid");
  if (c.expires_at && c.expires_at.getTime() < Date.now()) return no("This coupon has expired");
  if (c.max_uses != null && c.used_count >= c.max_uses) return no("This coupon has reached its usage limit");
  if (c.type === "flat" && currency !== "INR") return no("This coupon applies to INR orders only");
  const eligible = lines.filter((l) => c.applies_to === "all" || (c.applies_to === "products" ? l.kind === "product" : l.kind === "course"));
  const base = eligible.reduce((a, l) => a + l.unitPrice * l.qty, 0);
  if (base <= 0) return no("This coupon does not apply to the items in your cart");
  if (currency === "INR" && subtotal < Number(c.min_amount)) return no(`Minimum order of ₹${Number(c.min_amount)} required`);
  const discount = round2(Math.min(base, c.type === "percent" ? (base * Number(c.value)) / 100 : Number(c.value)));
  return { discount, code: c.code, message: c.referrer_email ? "Referral discount applied" : "Coupon applied", referrer: c.referrer_email };
}

export const round2 = (n: number) => Math.round(n * 100) / 100;

/** Storefront view of the catalogue with admin INR prices / stock applied (ISR-refreshed). */
export async function applyOverrides<T extends { slug: string; price: number; inStock: boolean }>(list: T[]): Promise<T[]> {
  return Promise.all(list.map(async (p) => {
    const pr = await resolvePrice(`product:${p.slug}`, "INR");
    const st = await stockOverride(p.slug);
    return { ...p, price: pr?.amount ?? p.price, inStock: st ?? p.inStock };
  }));
}
