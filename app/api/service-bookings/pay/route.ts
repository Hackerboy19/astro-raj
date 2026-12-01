import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { z } from "zod";
import { db } from "@/lib/server/db";
import { createRazorpayOrder, publicKeyId, razorpayEnabled } from "@/lib/server/razorpay";
import { recordPaymentIntent } from "@/lib/server/payments";
import { rateLimit } from "@/lib/server/rate-limit";

const schema = z.object({ id: z.string().max(40), token: z.string().min(10).max(80) });

/** Starts payment for a pooja/havan booking at the amount the team confirmed (never an amount from the browser). */
export async function POST(req: Request) {
  const limited = rateLimit(req, "service-pay", 10, 10 * 60_000);
  if (limited) return limited;
  const p = schema.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Invalid link" }, { status: 400 });
  const sql = db();
  if (!sql || !razorpayEnabled()) return NextResponse.json({ error: "Online payment is not available right now. Please WhatsApp us." }, { status: 503 });
  const [b] = await sql<{ id: string; amount: string; currency: string; payment_status: string; status: string; pay_token: string | null; name: string; email: string; phone: string }[]>`
    select id, amount, currency, payment_status, status, pay_token, name, email, phone from service_bookings where id = ${p.data.id}`;
  const okToken = b?.pay_token && b.pay_token.length === p.data.token.length && crypto.timingSafeEqual(Buffer.from(b.pay_token), Buffer.from(p.data.token));
  if (!b || !okToken) return NextResponse.json({ error: "This payment link is not valid" }, { status: 404 });
  if (b.payment_status === "paid") return NextResponse.json({ error: "This booking is already paid" }, { status: 409 });
  if (["cancelled", "refunded"].includes(b.status) || Number(b.amount) <= 0) return NextResponse.json({ error: "This booking is not awaiting payment" }, { status: 409 });
  try {
    const order = await createRazorpayOrder(Number(b.amount), b.id, { entity: "service", id: b.id }, b.currency);
    await sql`update service_bookings set razorpay_order_id = ${order.id}, updated_at = now() where id = ${b.id}`;
    await recordPaymentIntent("service", b.id, order.id, Number(b.amount), b.currency);
    return NextResponse.json({ id: b.id, payment: { provider: "razorpay", keyId: publicKeyId(), orderId: order.id, amount: order.amount, currency: order.currency }, prefill: { name: b.name, email: b.email, contact: b.phone } });
  } catch {
    return NextResponse.json({ error: "Payment could not be started. Please try again shortly." }, { status: 502 });
  }
}
