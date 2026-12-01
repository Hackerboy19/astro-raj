import { NextResponse } from "next/server";
import { z } from "zod";
import { currentCustomer } from "@/lib/server/customer-auth";
import { db } from "@/lib/server/db";

const schema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().max(20).regex(/^[+\d\s()-]*$/, "Enter a valid phone").optional().default(""),
  marketingEmail: z.boolean(), marketingWhatsapp: z.boolean(), reminders: z.boolean(),
});

/** Profile and notification preferences for the signed-in customer. Consent changes are timestamped. */
export async function POST(req: Request) {
  const email = await currentCustomer();
  if (!email) return NextResponse.json({ error: "Please sign in" }, { status: 401 });
  const p = schema.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: p.error.issues[0]?.message ?? "Please check the form" }, { status: 422 });
  const sql = db();
  if (!sql) return NextResponse.json({ error: "Unavailable" }, { status: 503 });
  const v = p.data;
  await sql`insert into customers (email, name, phone) values (${email}, ${v.name}, ${v.phone || null}) on conflict (email) do nothing`;
  await sql`update customers set name = ${v.name}, phone = ${v.phone || null}, reminders = ${v.reminders},
              consent_at = case when marketing_email <> ${v.marketingEmail} or marketing_whatsapp <> ${v.marketingWhatsapp} then now() else consent_at end,
              consent_source = case when marketing_email <> ${v.marketingEmail} or marketing_whatsapp <> ${v.marketingWhatsapp} then 'account' else consent_source end,
              unsubscribed_at = case when ${!v.marketingEmail && !v.marketingWhatsapp} and (marketing_email or marketing_whatsapp) then now() when ${v.marketingEmail} then null else unsubscribed_at end,
              marketing_email = ${v.marketingEmail}, marketing_whatsapp = ${v.marketingWhatsapp}, updated_at = now()
            where email = ${email}`;
  return NextResponse.json({ ok: true });
}
