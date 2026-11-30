import { NextResponse } from "next/server";
import { verifySchema } from "@/lib/validation";
import { verifyPaymentSignature, razorpayEnabled } from "@/lib/server/razorpay";
import { markPaid } from "@/lib/server/payments";

export async function POST(req: Request) {
  if (!razorpayEnabled()) return NextResponse.json({ error: "Payments not configured" }, { status: 503 });
  const parsed = verifySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid payment response" }, { status: 400 });
  const v = parsed.data;
  if (!verifyPaymentSignature(v.razorpay_order_id, v.razorpay_payment_id, v.razorpay_signature)) {
    return NextResponse.json({ error: "Payment signature could not be verified" }, { status: 400 });
  }
  const res = await markPaid(v.entity, v.id, v.razorpay_order_id, v.razorpay_payment_id, { via: "checkout" });
  if (!res.ok && res.reason === "not-found") return NextResponse.json({ error: "Booking not found for this payment" }, { status: 404 });
  return NextResponse.json({ ok: true, id: v.id });
}
