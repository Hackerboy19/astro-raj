import { NextResponse } from "next/server";
import { z } from "zod";
import { rateLimit } from "@/lib/server/rate-limit";

const Q = z.string().trim().min(2).max(80);

type OM = { name: string; latitude: number; longitude: number; timezone: string; country?: string; admin1?: string; admin2?: string; country_code?: string };

/** Birthplace search via Open-Meteo Geocoding API (free, documented: https://open-meteo.com/en/docs/geocoding-api). */
export async function GET(req: Request) {
  const limited = rateLimit(req, "geocode", 40, 60_000);
  if (limited) return limited;
  const parsed = Q.safeParse(new URL(req.url).searchParams.get("q"));
  if (!parsed.success) return NextResponse.json({ results: [] });
  try {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(parsed.data)}&count=8&language=en&format=json`;
    const r = await fetch(url, { next: { revalidate: 60 * 60 * 24 } });
    if (!r.ok) throw new Error(String(r.status));
    const data = (await r.json()) as { results?: OM[] };
    const results = (data.results ?? []).filter((p) => p.timezone).map((p) => ({
      name: p.name,
      label: [p.name, p.admin1 && p.admin1 !== p.name ? p.admin1 : null, p.country].filter(Boolean).join(", "),
      latitude: p.latitude, longitude: p.longitude, timezone: p.timezone, country: p.country_code,
    }));
    return NextResponse.json({ results }, { headers: { "Cache-Control": "public, max-age=3600" } });
  } catch {
    return NextResponse.json({ error: "Place search temporarily unavailable" }, { status: 502 });
  }
}
