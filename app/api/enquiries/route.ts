import { NextResponse } from "next/server";
import { enquirySchema, fieldErrors } from "@/lib/validation";
import { db } from "@/lib/server/db";
import { emailEnabled, notify } from "@/lib/server/notify";
import { rateLimit } from "@/lib/server/rate-limit";

export async function POST(req: Request) {
  const limited = rateLimit(req, "enquiries", 6, 10 * 60_000);
  if (limited) return limited;
  const parsed = enquirySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Please check the highlighted fields", fields: fieldErrors(parsed.error) }, { status: 422 });
  const v = parsed.data;
  if (v.website) return NextResponse.json({ ok: true }); // bot honeypot
  const sql = db();
  if (!sql && !emailEnabled()) return NextResponse.json({ error: "Messaging is temporarily unavailable. Please WhatsApp or call us." }, { status: 503 });
  try {
    let id = "";
    if (sql) {
      const [row] = await sql<{ id: number }[]>`insert into enquiries (type, name, email, phone, subject, message) values (${v.type}, ${v.name}, ${v.email || null}, ${v.phone || null}, ${v.subject ?? null}, ${v.message}) returning id`;
      id = `AR-E-${row.id}`;
    }
    await notify("enquiry", { id: id || "AR-E", email: v.email || undefined, name: v.name, title: "We received your message", rows: [["Subject", v.subject || v.type], ["Phone", v.phone || "—"]], customerFooter: "Our Rishikesh team will get back to you with guidance." });
    return NextResponse.json({ ok: true, id });
  } catch (e) {
    console.error("enquiry failed", (e as Error).message);
    return NextResponse.json({ error: "Could not send your message. Please try again." }, { status: 500 });
  }
}
