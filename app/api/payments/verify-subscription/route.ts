import { NextResponse } from "next/server";
import { z } from "zod";
import { razorpayEnabled, verifySubscriptionSignature } from "@/lib/server/razorpay";
import { chargeSubscription } from "@/lib/server/subscriptions";
import { db } from "@/lib/server/db";

const schema = z.object({ id: z.string().max(40), razorpay_payment_id: z.string().max(60), razorpay_subscription_id: z.string().max(60), razorpay_signature: z.string().max(200) });

/** Checkout callback for subscriptions — the signature is verified server-side before any access is granted. */
export async function POST(req: Request) {
  if (!razorpayEnabled()) return NextResponse.json({ error: "Payments not configured" }, { status: 503 });
  const p = schema.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Invalid payment response" }, { status: 400 });
  const v = p.data;
  if (!verifySubscriptionSignature(v.razorpay_payment_id, v.razorpay_subscription_id, v.razorpay_signature))
    return NextResponse.json({ error: "Payment signature could not be verified" }, { status: 400 });
  const sql = db();
  const [m] = sql ? await sql`select id from memberships where id = ${v.id} and razorpay_subscription_id = ${v.razorpay_subscription_id}` : [];
  if (!m) return NextResponse.json({ error: "Membership not found for this payment" }, { status: 404 });
  const r = await chargeSubscription({ subscriptionId: v.razorpay_subscription_id, paymentId: v.razorpay_payment_id, source: "checkout" });
  return r.ok ? NextResponse.json({ ok: true, id: v.id }) : NextResponse.json({ error: "Could not activate membership" }, { status: 500 });
}
