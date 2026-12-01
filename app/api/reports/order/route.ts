import { NextResponse } from "next/server";
import { recordConsent } from "@/lib/server/consent";
import { reportOrderSchema, fieldErrors } from "@/lib/validation";
import { db, newId, upsertCustomer } from "@/lib/server/db";
import { resolvePrice, supportedCurrencies, currencyFromRequest } from "@/lib/server/prices";
import { createRazorpayOrder, publicKeyId, razorpayEnabled } from "@/lib/server/razorpay";
import { recordPaymentIntent } from "@/lib/server/payments";
import { rateLimit } from "@/lib/server/rate-limit";

/** Paid reports (expert-prepared). Only sold when the report type is active AND has an admin-set price. */
export async function POST(req: Request) {
  const limited = rateLimit(req, "report-order", 8, 10 * 60_000);
  if (limited) return limited;
  const parsed = reportOrderSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Please check the highlighted fields", fields: fieldErrors(parsed.error) }, { status: 422 });
  const v = parsed.data;
  const sql = db();
  if (!sql) return NextResponse.json({ error: "Report orders are temporarily unavailable." }, { status: 503 });
  const [type] = await sql<{ code: string; name: string; active: boolean; needs_partner: boolean; delivery: string }[]>`select * from report_types where code = ${v.code}`;
  if (!type || !type.active || type.delivery !== "expert") return NextResponse.json({ error: "This report is not available" }, { status: 404 });
  if (type.needs_partner && !v.partner) return NextResponse.json({ error: "Partner birth details are required", fields: { partner: "Required" } }, { status: 422 });
  let currency = v.currency && supportedCurrencies().includes(v.currency) ? v.currency : currencyFromRequest(req);
  let price = await resolvePrice(`report:${type.code}`, currency);
  if (!price && currency !== "INR") { currency = "INR"; price = await resolvePrice(`report:${type.code}`, "INR"); }
  if (!price || price.amount <= 0) return NextResponse.json({ error: "This report is not available for purchase yet" }, { status: 404 });
  if (!razorpayEnabled()) return NextResponse.json({ error: "Online payment is not available right now. Please WhatsApp us to order this report." }, { status: 503 });

  const id = newId("C").replace("AR-C-", "AR-R-");
  const customerId = await upsertCustomer(sql, { email: v.email, name: v.name, phone: v.phone, country: v.country });
  await recordConsent(v.email, { marketingEmail: v.marketingEmail, marketingWhatsapp: v.marketingWhatsapp }, "report-form");
  await sql`insert into report_orders (id, report_code, customer_id, name, email, phone, country, birth, partner, questions, currency, amount)
            values (${id}, ${type.code}, ${customerId}, ${v.name}, ${v.email}, ${v.phone}, ${v.country}, ${sql.json(v.birth)}, ${v.partner ? sql.json(v.partner) : null}, ${v.questions ?? null}, ${currency}, ${price.amount})`;
  try {
    const order = await createRazorpayOrder(price.amount, id, { entity: "report", id }, currency);
    await sql`update report_orders set razorpay_order_id = ${order.id} where id = ${id}`;
    await recordPaymentIntent("report", id, order.id, price.amount, currency);
    return NextResponse.json({ id, amount: price.amount, currency, payment: { provider: "razorpay", keyId: publicKeyId(), orderId: order.id, amount: order.amount, currency: order.currency } });
  } catch (e) {
    console.error("report order payment init failed", id, (e as Error).message);
    return NextResponse.json({ error: "Payment could not be started. Please try again shortly." }, { status: 502 });
  }
}
