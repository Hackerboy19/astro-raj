import "server-only";
import { cookies } from "next/headers";

export type Attribution = { source?: string; medium?: string; campaign?: string; landing?: string; ga_cid?: string; coupon?: string };
export const UTM_COOKIE = "ar_utm";

/** First-touch campaign data (set client-side from utm_* parameters) and the GA4 client id, for revenue attribution. */
export async function readAttribution(extra: Partial<Attribution> = {}): Promise<Attribution | null> {
  try {
    const jar = await cookies();
    const out: Attribution = {};
    const raw = jar.get(UTM_COOKIE)?.value;
    if (raw) {
      const u = JSON.parse(decodeURIComponent(raw)) as Record<string, string>;
      for (const k of ["source", "medium", "campaign", "landing"] as const) if (typeof u[k] === "string") out[k] = u[k].slice(0, 120);
    }
    const ga = jar.get("_ga")?.value; // GA1.1.123456789.1700000000 → 123456789.1700000000
    if (ga) out.ga_cid = ga.split(".").slice(-2).join(".");
    Object.assign(out, Object.fromEntries(Object.entries(extra).filter(([, v]) => v)));
    return Object.keys(out).length ? out : null;
  } catch { return null; }
}
