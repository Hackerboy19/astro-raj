import { NextResponse } from "next/server";
import { recordConsent } from "@/lib/server/consent";
import { orderSchema, fieldErrors } from "@/lib/validation";
import { applyCoupon, isIndia, priceCart, round2, shippingConfig } from "@/lib/server/commerce";
import { db, newId, upsertCustomer } from "@/lib/server/db";
import { createRazorpayOrder, publicKeyId, razorpayEnabled } from "@/lib/server/razorpay";
import { recordPaymentIntent } from "@/lib/server/payments";
import { emailEnabled, notify } from "@/lib/server/notify";
import { rateLimit } from "@/lib/server/rate-limit";
import { formatMoney } from "@/lib/currency";
import { currencyFromRequest } from "@/lib/server/prices";

/** Quote only (no side effects): POST /api/orders?quote=1 */
export async function POST(req: Request) {
  const quoteOnly = new URL(req.url).searchParams.get("quote") === "1";
  if (!quoteOnly) { const limited = rateLimit(req, "orders", 10, 10 * 60_000); if (limited) return limited; }

  const body = await req.json().catch(() => null);
  const parsed = quoteOnly
    ? orderSchema.pick({ items: true, coupon: true, currency: true }).extend({ country: orderSchema.shape.address.unwrap().shape.country.optional() }).safeParse(body)
    : orderSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Please check the highlighted fields", fields: fieldErrors(parsed.error) }, { status: 422 });
  const v = parsed.data as typeof parsed.data & { country?: string; address?: { country: string } };

  const { lines, problems, subtotal, hasPhysical, currency, currencyFallback } = await priceCart(v.items, v.currency ?? currencyFromRequest(req));
  const inr = (n: number) => formatMoney(n, currency);
  if (!lines.length) return NextResponse.json({ error: problems[0] ?? "Your cart is empty" }, { status: 400 });
  const country = v.address?.country ?? v.country;
  const domestic = isIndia(country);
  const shipping = hasPhysical && domestic && currency === "INR" ? shippingConfig().domestic : 0;
  const needsShippingQuote = hasPhysical && !domestic;
  const coupon = await applyCoupon(v.coupon || undefined, lines, subtotal, currency);
  const total = round2(Math.max(0, subtotal - coupon.discount + shipping));

  const quote = { lines, problems, subtotal, shipping, discount: coupon.discount, couponMessage: coupon.message, total, needsShippingQuote, currency, currencyFallback };
  if (quoteOnly) return NextResponse.json(quote);

  const o = v as unknown as import("@/lib/validation").OrderInput;
  if (hasPhysical && !o.address) return NextResponse.json({ error: "Please add a shipping address", fields: { address: "Required for physical items" } }, { status: 422 });
  if (problems.length) return NextResponse.json({ error: problems[0], ...quote }, { status: 409 });

  const sql = db();
  if (!sql) return NextResponse.json({ error: emailEnabled() ? "Checkout is being set up. Please WhatsApp us to place your order." : "Checkout is temporarily unavailable. Please WhatsApp us to place your order." }, { status: 503 });

  const id = newId("O");
  try {
    const customerId = await upsertCustomer(sql, { email: o.email, name: o.name, phone: o.phone, country });
    await recordConsent(o.email, { marketingEmail: o.marketingEmail, marketingWhatsapp: o.marketingWhatsapp }, "order-form");
    const status = needsShippingQuote ? "awaiting_shipping_quote" : "pending_payment";
    await sql`insert into orders (id, customer_id, name, email, phone, shipping_address, items, subtotal, shipping, discount, coupon_code, total, currency, country, status, admin_notes)
      values (${id}, ${customerId}, ${o.name}, ${o.email}, ${o.phone}, ${o.address ? sql.json(o.address) : null}, ${sql.json(lines)}, ${subtotal}, ${shipping},
              ${coupon.discount}, ${coupon.code}, ${total}, ${currency}, ${country ?? null}, ${status}, ${o.notes ?? null})`;

    if (needsShippingQuote || !razorpayEnabled()) {
      await notify("order", {
        id, email: o.email, name: o.name, title: needsShippingQuote ? "International order request received" : "Order received",
        rows: [["Items", lines.map((l) => `${l.name} × ${l.qty}`).join(", ")], ["Subtotal", inr(subtotal)], ["Country", country ?? "India"]],
        customerFooter: needsShippingQuote ? "We will confirm international courier charges and send a secure payment link." : "Our team will share secure payment details on WhatsApp shortly.",
      });
      return NextResponse.json({ id, ...quote, payment: null, status });
    }

    try {
      const rzp = await createRazorpayOrder(total, id, { entity: "order", id }, currency);
      await sql`update orders set razorpay_order_id = ${rzp.id} where id = ${id}`;
      await recordPaymentIntent("order", id, rzp.id, total, currency, coupon.code);
      return NextResponse.json({ id, ...quote, status, payment: { provider: "razorpay", keyId: publicKeyId(), orderId: rzp.id, amount: rzp.amount, currency: rzp.currency } });
    } catch (e) {
      console.error("razorpay order failed", id, (e as Error).message);
      await sql`update orders set admin_notes = concat_ws(E'\n', admin_notes, 'Payment gateway unavailable at checkout — send payment link') where id = ${id}`;
      await notify("order", { id, email: o.email, name: o.name, title: "Order received", rows: [["Items", lines.map((l) => `${l.name} × ${l.qty}`).join(", ")], ["Total", inr(total)]], customerFooter: "Our team will share a secure payment link shortly." });
      return NextResponse.json({ id, ...quote, payment: null, status });
    }
  } catch (e) {
    console.error("order failed", id, (e as Error).message);
    return NextResponse.json({ error: "We could not place your order. Please try again." }, { status: 500 });
  }
}
