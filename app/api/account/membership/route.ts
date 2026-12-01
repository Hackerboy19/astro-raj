import { NextResponse } from "next/server";
import { z } from "zod";
import { currentCustomer } from "@/lib/server/customer-auth";
import { db } from "@/lib/server/db";
import { cancelSubscription } from "@/lib/server/razorpay";
import { logPaymentEvent } from "@/lib/server/payments";

/** Cancel auto-renewal. Access continues until the end of the period already paid for; no refund is implied. */
export async function POST(req: Request) {
  const email = await currentCustomer();
  if (!email) return NextResponse.json({ error: "Please sign in" }, { status: 401 });
  const p = z.object({ id: z.string().max(40) }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  const sql = db();
  if (!sql) return NextResponse.json({ error: "Unavailable" }, { status: 503 });
  const [m] = await sql<{ id: string; razorpay_subscription_id: string | null; cancel_at_period_end: boolean }[]>`
    select id, razorpay_subscription_id, cancel_at_period_end from memberships where id = ${p.data.id} and email = ${email} and payment_status = 'paid'`;
  if (!m) return NextResponse.json({ error: "Membership not found" }, { status: 404 });
  if (m.cancel_at_period_end) return NextResponse.json({ ok: true, already: true });
  if (m.razorpay_subscription_id) {
    try { await cancelSubscription(m.razorpay_subscription_id, true); }
    catch (e) { return NextResponse.json({ error: `Could not cancel with the payment provider: ${(e as Error).message}` }, { status: 502 }); }
  }
  await sql`update memberships set cancel_at_period_end = true, updated_at = now() where id = ${m.id}`;
  await logPaymentEvent({ subscriptionId: m.razorpay_subscription_id, event: "subscription.cancel_requested", source: "checkout", payload: { membership: m.id, by: "customer" } });
  return NextResponse.json({ ok: true });
}
