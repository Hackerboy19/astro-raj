import "server-only";
import { cache } from "react";
import { CMS_KEYS, type CmsKey, type CmsValue } from "@/lib/cms";
import { db } from "./db";

const loadAll = cache(async () => {
  const sql = db();
  const map = new Map<string, unknown>();
  if (!sql) return map;
  try { for (const r of await sql<{ key: string; value: unknown }[]>`select key, value from site_content`) map.set(r.key, r.value); } catch { /* table missing */ }
  return map;
});

/** Admin-edited content with the published default as fallback. */
export async function getContent<K extends CmsKey>(key: K): Promise<CmsValue<K>> {
  const def = CMS_KEYS.find((k) => k.key === key)!;
  const v = (await loadAll()).get(key);
  const parsed = v === undefined ? null : def.schema.safeParse(v);
  return (parsed?.success && parsed.data != null ? parsed.data : def.default) as CmsValue<K>;
}

/** Active membership plans (empty when none configured — the membership page is then not published). */
export const activePlans = cache(async () => {
  const sql = db();
  if (!sql) return [];
  try {
    return await sql<{ code: string; name: string; summary: string; benefits: string[]; duration_days: number }[]>`select code, name, summary, benefits, duration_days from membership_plans where active order by sort, name`;
  } catch { return []; }
});

export const reportTypes = cache(async (activeOnly = true) => {
  const sql = db();
  const fallback = [{ code: "free-kundli", name: "Free Janma Kundli (Automated)", summary: "Rashi (D1) & Navamsa (D9) charts, planetary positions, nakshatra and Vimshottari Mahadasha timeline — calculated automatically and delivered instantly as a PDF.", delivery: "instant", turnaround: "Instant download", needs_partner: false, active: true }];
  if (!sql) return fallback;
  try {
    const rows = await sql<{ code: string; name: string; summary: string; delivery: "instant" | "expert"; turnaround: string; needs_partner: boolean; active: boolean }[]>`select * from report_types order by sort`;
    return activeOnly ? rows.filter((r) => r.active) : rows;
  } catch { return fallback; }
});
