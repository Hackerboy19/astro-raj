import "server-only";
import { db } from "./db";
import { fetchOrderPayments, razorpayEnabled } from "./razorpay";
import { logPaymentEvent, markPaid, type Entity } from "./payments";

/**
 * Payment status reconciliation: for checkouts still "created" after 10 minutes (customer closed the window before the
 * callback and the webhook was missed), ask Razorpay directly. A captured payment marks the order paid through the same
 * idempotent markPaid path; an order whose every attempt failed is marked failed. Nothing is ever marked paid without
 * Razorpay confirming a captured payment.
 */
export async function reconcilePayments(limit = 50) {
  const sql = db();
  if (!sql || !razorpayEnabled()) return { checked: 0, captured: 0, failed: 0, errors: 0, skipped: true };
  const rows = await sql<{ entity_type: Entity; entity_id: string; razorpay_order_id: string }[]>`
    select entity_type, entity_id, razorpay_order_id from payments
    where status = 'created' and razorpay_order_id like 'order_%'
      and created_at < now() - interval '10 minutes' and created_at > now() - interval '7 days'
    order by created_at limit ${limit}`;
  let captured = 0, failed = 0, errors = 0;
  for (const r of rows) {
    try {
      const attempts = await fetchOrderPayments(r.razorpay_order_id);
      const ok = attempts.find((a) => a.status === "captured");
      if (ok) {
        const res = await markPaid(r.entity_type, r.entity_id, r.razorpay_order_id, ok.id, { via: "reconcile" }, "reconcile");
        if (res.ok) captured++;
        await logPaymentEvent({ orderId: r.razorpay_order_id, paymentId: ok.id, event: "reconcile.captured", source: "reconcile", amount: ok.amount / 100 });
      } else if (attempts.length && attempts.every((a) => a.status === "failed")) {
        await sql`update payments set status = 'failed', updated_at = now() where razorpay_order_id = ${r.razorpay_order_id} and status = 'created'`;
        await logPaymentEvent({ orderId: r.razorpay_order_id, event: "reconcile.failed", source: "reconcile" });
        failed++;
      }
    } catch { errors++; }
  }
  return { checked: rows.length, captured, failed, errors, skipped: false };
}
