import { NextResponse } from "next/server";
import { verifyWebhookSignature } from "@/lib/server/razorpay";
import { logPaymentEvent, markPaid, type Entity } from "@/lib/server/payments";
import { chargeSubscription, subscriptionStatus } from "@/lib/server/subscriptions";
import { db } from "@/lib/server/db";

/**
 * Razorpay webhook (Dashboard → Settings → Webhooks → https://<site>/api/payments/webhook, secret = RAZORPAY_WEBHOOK_SECRET).
 * Events: payment.captured, payment.failed, refund.processed, and for memberships subscription.activated,
 * subscription.charged, subscription.pending, subscription.halted, subscription.cancelled, subscription.completed.
 * Every verified event is written to payment_events; state changes are idempotent.
 */
type Evt = {
  event: string;
  payload: {
    payment?: { entity: { id: string; order_id: string; amount: number; notes?: Record<string, string>; error_description?: string } };
    refund?: { entity: { id: string; payment_id: string; amount: number } };
    subscription?: { entity: { id: string; current_end?: number | null; notes?: Record<string, string> } };
  };
};

export async function POST(req: Request) {
  const raw = await req.text();
  if (!verifyWebhookSignature(raw, req.headers.get("x-razorpay-signature") ?? "")) return NextResponse.json({ error: "bad signature" }, { status: 401 });
  const evt = JSON.parse(raw) as Evt;
  const sql = db();
  const pay = evt.payload.payment?.entity, sub = evt.payload.subscription?.entity, ref = evt.payload.refund?.entity;
  await logPaymentEvent({ orderId: pay?.order_id, paymentId: pay?.id ?? ref?.payment_id, subscriptionId: sub?.id, event: `webhook.${evt.event}`, source: "webhook", amount: pay ? pay.amount / 100 : ref ? ref.amount / 100 : null, payload: { event: evt.event, error: pay?.error_description } });
  try {
    if (evt.event === "subscription.charged" && sub && pay) {
      await chargeSubscription({ subscriptionId: sub.id, paymentId: pay.id, amountPaise: pay.amount, periodEnd: sub.current_end ?? null, source: "webhook" });
    } else if (evt.event.startsWith("subscription.") && sub) {
      await subscriptionStatus(sub.id, evt.event);
    } else if (evt.event === "payment.captured" && pay) {
      let entity = pay.notes?.entity as Entity | undefined;
      let id = pay.notes?.id;
      if ((!entity || !id) && sql) {
        const [row] = await sql<{ entity_type: string; entity_id: string }[]>`select entity_type, entity_id from payments where razorpay_order_id = ${pay.order_id}`;
        entity = row?.entity_type as Entity | undefined; id = row?.entity_id;
      }
      // Subscription invoices carry the subscription in notes; those are handled by subscription.charged
      if (entity && id && entity !== "membership") await markPaid(entity, id, pay.order_id, pay.id, { via: "webhook" }, "webhook");
      else if (entity === "membership" && id && sql) {
        const [m] = await sql<{ razorpay_order_id: string | null }[]>`select razorpay_order_id from memberships where id = ${id}`;
        if (m?.razorpay_order_id === pay.order_id) await markPaid("membership", id, pay.order_id, pay.id, { via: "webhook" }, "webhook");
      }
    } else if (evt.event === "payment.failed" && pay && sql) {
      await sql`update payments set status = 'failed', updated_at = now() where razorpay_order_id = ${pay.order_id} and status = 'created'`;
    } else if (evt.event === "refund.processed" && ref && sql) {
      await sql`update payments set refunded_amount = least(amount, refunded_amount + ${ref.amount / 100}),
                status = case when refunded_amount + ${ref.amount / 100} >= amount then 'refunded' else 'partially_refunded' end, updated_at = now()
                where razorpay_payment_id = ${ref.payment_id}
                  and not exists (select 1 from payment_events where event = 'refund.applied' and payload->>'refund_id' = ${ref.id})`;
      await logPaymentEvent({ paymentId: ref.payment_id, event: "refund.applied", source: "webhook", amount: ref.amount / 100, payload: { refund_id: ref.id } });
    }
  } catch (e) {
    console.error("webhook error", (e as Error).message);
    return NextResponse.json({ error: "processing error" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
