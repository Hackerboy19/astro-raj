import { NextResponse } from "next/server";
import { currentAdmin } from "@/lib/admin/auth";
import { db } from "@/lib/server/db";
import { CONSENT, SEGMENTS, type SegmentKey } from "@/lib/admin/segments";

/** CSV export of a segment for a marketing channel — only customers who consented to that channel are included. */
export async function GET(req: Request) {
  const admin = await currentAdmin();
  if (!admin?.perms.has("marketing")) return NextResponse.json({ error: "Not allowed" }, { status: 403 });
  const u = new URL(req.url);
  const seg = u.searchParams.get("segment") as SegmentKey, channel = (u.searchParams.get("channel") ?? "email") as "email" | "whatsapp";
  if (!(seg in SEGMENTS) || !(channel === "email" || channel === "whatsapp")) return NextResponse.json({ error: "Unknown segment" }, { status: 400 });
  const sql = db();
  if (!sql) return NextResponse.json({ error: "Unavailable" }, { status: 503 });
  const rows = await sql.unsafe(`select c.name, c.email, coalesce(c.phone,'') phone, coalesce(c.country,'') country, to_char(c.consent_at,'YYYY-MM-DD') consent_date, coalesce(c.consent_source,'') consent_source
    from customers c where ${SEGMENTS[seg].where} and ${CONSENT[channel]} and c.unsubscribed_at is null order by c.name`) as unknown as Record<string, string>[];
  await sql`insert into admin_audit (actor, action, entity, entity_id, details) values (${admin.email ?? admin.role}, 'segmentExport', 'customers', ${seg}, ${sql.json({ channel, count: rows.length })})`;
  const cell = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  const csv = ["name,email,phone,country,consent_date,consent_source", ...rows.map((r) => [r.name, r.email, r.phone, r.country, r.consent_date, r.consent_source].map((v) => cell(String(v ?? ""))).join(","))].join("\n");
  return new NextResponse(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="astroraj-${seg}-${channel}.csv"`, "Cache-Control": "no-store" } });
}
