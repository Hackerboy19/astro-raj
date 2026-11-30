import "server-only";
import { NextResponse } from "next/server";

/** Best-effort in-memory limiter (per server instance). Use a shared store (e.g. Upstash) for strict limits. */
const buckets = new Map<string, { n: number; reset: number }>();

export function clientIp(req: Request) {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
}

export function rateLimit(req: Request, name: string, max: number, windowMs: number) {
  const key = `${name}:${clientIp(req)}`;
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.reset < now) { buckets.set(key, { n: 1, reset: now + windowMs }); return null; }
  b.n++;
  if (b.n > max) return NextResponse.json({ error: "Too many requests — please wait a moment and try again." }, { status: 429 });
  if (buckets.size > 5000) for (const [k, v] of buckets) if (v.reset < now) buckets.delete(k);
  return null;
}
