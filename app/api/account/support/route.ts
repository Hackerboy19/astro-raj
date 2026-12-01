import { NextResponse } from "next/server";
import { z } from "zod";
import { currentCustomer } from "@/lib/server/customer-auth";
import { db } from "@/lib/server/db";
import { notify } from "@/lib/server/notify";
import { rateLimit } from "@/lib/server/rate-limit";

const TOPICS = ["return", "refund", "reschedule", "report", "course", "membership", "other"] as const;
const schema = z.object({ topic: z.enum(TOPICS), reference: z.string().trim().max(40).optional().default(""), message: z.string().trim().min(10).max(2000) });

/** Customer support requests (returns, refunds, reschedules…) — they land in Admin → Enquiries with the topic and reference. */
export async function POST(req: Request) {
  const limited = rateLimit(req, "support", 5, 30 * 60_000);
  if (limited) return limited;
  const email = await currentCustomer();
  if (!email) return NextResponse.json({ error: "Please sign in" }, { status: 401 });
  const p = schema.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: p.error.issues[0]?.message ?? "Please check the form" }, { status: 422 });
  const sql = db();
  if (!sql) return NextResponse.json({ error: "Unavailable" }, { status: 503 });
  const [c] = await sql<{ name: string; phone: string | null }[]>`select name, phone from customers where email = ${email}`;
  const [row] = await sql<{ id: number }[]>`insert into enquiries (type, name, email, phone, subject, message, topic, reference)
    values ('support', ${c?.name ?? email}, ${email}, ${c?.phone ?? null}, ${`Support: ${p.data.topic}${p.data.reference ? ` · ${p.data.reference}` : ""}`}, ${p.data.message}, ${p.data.topic}, ${p.data.reference || null}) returning id`;
  await notify("enquiry", { id: `SUP-${row.id}`, email, name: c?.name ?? email, title: "We received your request", rows: [["Topic", p.data.topic], ["Reference", p.data.reference || "—"]],
    customerFooter: "Our team will reply by email or WhatsApp. Returns and refunds follow the published Refund & Cancellation Policy." }).catch(() => undefined);
  return NextResponse.json({ ok: true, id: `SUP-${row.id}` });
}
