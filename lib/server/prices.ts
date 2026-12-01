import "server-only";
import { courses, getCourse, getProduct, getService, getTier, pricingMatrix, products, services } from "@/lib/content";
import { KNOWN_CURRENCIES, CURRENCY_COOKIE, currencyForCountry } from "@/lib/currency";
import { db } from "./db";

export type PriceRow = { amount: number; compareAt: number | null };

/** Enabled currencies: INR always; others only if listed in SUPPORTED_CURRENCIES and known to the gateway. */
export function supportedCurrencies(): string[] {
  const list = (process.env.SUPPORTED_CURRENCIES ?? "INR").split(",").map((c) => c.trim().toUpperCase()).filter((c) => KNOWN_CURRENCIES[c]);
  return ["INR", ...list.filter((c) => c !== "INR")];
}

/** Published catalogue price (INR) for a key — the default when the admin has not set one. */
export function catalogPrice(key: string): PriceRow | null {
  const [kind, id] = [key.slice(0, key.indexOf(":")), key.slice(key.indexOf(":") + 1)];
  if (kind === "consult") { const t = getTier(id); return t ? { amount: t.price, compareAt: t.originalPrice ?? null } : null; }
  if (kind === "service") { const s = getService(id); return s ? { amount: s.priceStartingFrom, compareAt: null } : null; }
  if (kind === "course") { const c = getCourse(id); return c ? { amount: c.price, compareAt: c.originalPrice ?? null } : null; }
  if (kind === "product") { const p = getProduct(id); return p ? { amount: p.price, compareAt: p.originalPrice ?? null } : null; }
  return null; // reports & memberships have no published price: admin must set one
}

export const ALL_CATALOG_KEYS = () => [
  ...pricingMatrix.map((t) => `consult:${t.id}`), ...services.map((s) => `service:${s.slug}`),
  ...courses.map((c) => `course:${c.slug}`), ...products.map((p) => `product:${p.slug}`),
];

type Cache = { at: number; rows: Map<string, PriceRow & { active: boolean }>; legacy: Map<string, { price: number | null; inStock: boolean | null; qty: number | null }> };
// Kept on globalThis so every route bundle in the server process shares one cache (and one invalidation)
const G = globalThis as unknown as { __arPrices?: Cache | null };
let cache: Cache | null = G.__arPrices ?? null;

export function invalidatePrices() { cache = null; G.__arPrices = null; }

async function load(): Promise<Cache> {
  cache = G.__arPrices ?? cache;
  if (cache && Date.now() - cache.at < 30_000) return cache;
  const rows = new Map<string, PriceRow & { active: boolean }>();
  const legacy = new Map<string, { price: number | null; inStock: boolean | null; qty: number | null }>();
  const sql = db();
  if (sql) {
    try {
      for (const r of await sql<{ key: string; currency: string; amount: string; compare_at: string | null; active: boolean }[]>`select * from price_list`)
        rows.set(`${r.key}|${r.currency}`, { amount: Number(r.amount), compareAt: r.compare_at == null ? null : Number(r.compare_at), active: r.active });
      for (const r of await sql<{ slug: string; price: string | null; in_stock: boolean | null; stock_qty: number | null }[]>`select slug, price, in_stock, stock_qty from product_overrides`)
        legacy.set(r.slug, { price: r.price == null ? null : Number(r.price), inStock: r.in_stock, qty: r.stock_qty });
    } catch { /* tables missing → catalogue defaults */ }
  }
  cache = { at: Date.now(), rows, legacy };
  G.__arPrices = cache;
  return cache;
}

/** Effective price for a key in a currency, or null when the item is not sold in that currency. */
export async function resolvePrice(key: string, currency = "INR"): Promise<PriceRow | null> {
  const { rows, legacy } = await load();
  const row = rows.get(`${key}|${currency}`);
  if (row) return row.active ? { amount: row.amount, compareAt: row.compareAt } : null;
  if (currency !== "INR") return null;
  const base = catalogPrice(key);
  if (base && key.startsWith("product:")) {
    const l = legacy.get(key.slice(8));
    if (l?.price != null) return { amount: l.price, compareAt: base.compareAt };
  }
  return base;
}

/** Admin stock state: an explicit out-of-stock flag, or a tracked quantity that has reached zero, wins over the catalogue. */
export async function stockOverride(slug: string) {
  const o = (await load()).legacy.get(slug);
  if (!o) return null;
  const live = o.qty != null ? await stockQty(slug) : null;
  if (live != null && live <= 0) return false;
  return o.inStock ?? (o.qty != null ? true : null);
}
/** Tracked quantity on hand, or null when the product is not quantity-tracked. */
export async function stockQty(slug: string) {
  // Read live (not cached) so checkout never sells stock that was just bought
  const sql = db();
  if (!sql) return null;
  try { const [r] = await sql<{ stock_qty: number | null }[]>`select stock_qty from product_overrides where slug = ${slug}`; return r?.stock_qty ?? null; }
  catch { return (await load()).legacy.get(slug)?.qty ?? null; }
}

/** Full price map for a currency (used by the client price provider). */
export async function priceMap(currency: string, extraKeys: string[] = []) {
  const { rows } = await load();
  const keys = new Set([...ALL_CATALOG_KEYS(), ...extraKeys, ...[...rows.keys()].map((k) => k.split("|")[0])]);
  const out: Record<string, PriceRow> = {};
  for (const k of keys) { const p = await resolvePrice(k, currency); if (p) out[k] = p; }
  return out;
}

/** Visitor currency: cookie if valid, else country (Vercel geo header), else INR. */
export function currencyFromRequest(req: Request) {
  const supported = supportedCurrencies();
  const cookie = req.headers.get("cookie")?.match(new RegExp(`${CURRENCY_COOKIE}=([A-Z]{3})`))?.[1];
  if (cookie && supported.includes(cookie)) return cookie;
  return currencyForCountry(req.headers.get("x-vercel-ip-country"), supported);
}

export const countryFromRequest = (req: Request) => req.headers.get("x-vercel-ip-country") ?? null;
