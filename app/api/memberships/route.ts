import { NextResponse } from "next/server";
import { membershipSchema, fieldErrors } from "@/lib/validation";
import { db, newId, upsertCustomer } from "@/lib/server/db";
import { currencyFromRequest, resolvePrice, supportedCurrencies } from "@/lib/server/prices";
import { createRazorpayOrder, publicKeyId, razorpayEnabled } from "@/lib/server/razorpay";
import { recordPaymentIntent } from "@/lib/server/payments";
import { rateLimit } from "@/lib/server/rate-limit";

export async function POST(req: Request) {
  const limited = rateLimit(req, "membership", 6, 10 * 60_000);
  if (limited) return limited;
  const parsed = membershipSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Please check the highlighted fields", fields: fieldErrors(parsed.error) }, { status: 422 });
  const v = parsed.data;
  const sql = db();
  if (!sql) return NextResponse.json({ error: "Memberships are temporarily unavailable." }, { status: 503 });
  const [plan] = await sql<{ code: string; active: boolean }[]>`select code, active from membership_plans where code = ${v.plan}`;
  if (!plan?.active) return NextResponse.json({ error: "This plan is not available" }, { status: 404 });
  let currency = v.currency && supportedCurrencies().includes(v.currency) ? v.currency : currencyFromRequest(req);
  let price = await resolvePrice(`membership:${plan.code}`, currency);
  if (!price && currency !== "INR") { currency = "INR"; price = await resolvePrice(`membership:${plan.code}`, "INR"); }
  if (!price || price.amount <= 0) return NextResponse.json({ error: "This plan is not available for purchase yet" }, { status: 404 });
  if (!razorpayEnabled()) return NextResponse.json({ error: "Online payment is not available right now. Please WhatsApp us." }, { status: 503 });
  const id = newId("C").replace("AR-C-", "AR-M-");
  const customerId = await upsertCustomer(sql, { email: v.email, name: v.name, phone: v.phone, country: v.country });
  await sql`insert into memberships (id, plan_code, customer_id, name, email, phone, currency, amount) values (${id}, ${plan.code}, ${customerId}, ${v.name}, ${v.email}, ${v.phone}, ${currency}, ${price.amount})`;
  try {
    const order = await createRazorpayOrder(price.amount, id, { entity: "membership", id }, currency);
    await sql`update memberships set razorpay_order_id = ${order.id} where id = ${id}`;
    await recordPaymentIntent("membership", id, order.id, price.amount);
    return NextResponse.json({ id, payment: { provider: "razorpay", keyId: publicKeyId(), orderId: order.id, amount: order.amount, currency: order.currency } });
  } catch {
    return NextResponse.json({ error: "Payment could not be started. Please try again shortly." }, { status: 502 });
  }
}
