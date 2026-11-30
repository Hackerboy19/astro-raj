import { NextResponse } from "next/server";
import { verifyWebhookSignature } from "@/lib/server/razorpay";
import { markPaid } from "@/lib/server/payments";
import { db } from "@/lib/server/db";

/**
 * Razorpay webhook (Dashboard → Settings → Webhooks → https://astroraj.org/api/payments/webhook,
 * events: payment.captured, payment.failed, refund.processed; secret = RAZORPAY_WEBHOOK_SECRET).
 * Guarantees bookings are confirmed even if the customer closes the browser before the callback.
 */
export async function POST(req: Request) {
  const raw = await req.text();
  if (!verifyWebhookSignature(raw, req.headers.get("x-razorpay-signature") ?? "")) return NextResponse.json({ error: "bad signature" }, { status: 401 });
  const evt = JSON.parse(raw) as { event: string; payload: { payment?: { entity: { id: string; order_id: string; notes?: Record<string, string> } }; refund?: { entity: { payment_id: string; amount: number } } } };
  const sql = db();
  try {
    if (evt.event === "payment.captured" && evt.payload.payment) {
      const p = evt.payload.payment.entity;
      let entity = p.notes?.entity as import("@/lib/server/payments").Entity | undefined;
      let id = p.notes?.id;
      if ((!entity || !id) && sql) {
        const [row] = await sql<{ entity_type: string; entity_id: string }[]>`select entity_type, entity_id from payments where razorpay_order_id = ${p.order_id}`;
        entity = row?.entity_type as typeof entity; id = row?.entity_id;
      }
      if (entity && id) await markPaid(entity, id, p.order_id, p.id, { via: "webhook" });
    } else if (evt.event === "payment.failed" && evt.payload.payment && sql) {
      await sql`update payments set status = 'failed', updated_at = now() where razorpay_order_id = ${evt.payload.payment.entity.order_id} and status = 'created'`;
    } else if (evt.event === "refund.processed" && evt.payload.refund && sql) {
      const r = evt.payload.refund.entity;
      await sql`update payments set refunded_amount = refunded_amount + ${r.amount / 100},
                status = case when refunded_amount + ${r.amount / 100} >= amount then 'refunded' else 'partially_refunded' end, updated_at = now()
                where razorpay_payment_id = ${r.payment_id}`;
    }
  } catch (e) {
    console.error("webhook error", (e as Error).message);
    return NextResponse.json({ error: "processing error" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
