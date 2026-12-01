import "server-only";
import { db } from "./db";
import { notify } from "./notify";
import { getCourse, getService } from "@/lib/content";
import { formatMoney } from "@/lib/currency";
import { readAttribution } from "./attribution";
import { trackPurchase } from "./ga4";
import { ensureInvoice } from "./invoices";
import { invalidatePrices } from "./prices";

export type Entity = "consultation" | "service" | "order" | "report" | "membership";
export const TABLE: Record<Entity, string> = { consultation: "consultation_bookings", service: "service_bookings", order: "orders", report: "report_orders", membership: "memberships" };

/** Append-only transaction log: every order creation, verification, webhook, reconciliation and refund. */
export async function logPaymentEvent(e: { orderId?: string | null; paymentId?: string | null; subscriptionId?: string | null; event: string; source: "checkout" | "webhook" | "reconcile" | "admin" | "system"; amount?: number | null; payload?: unknown }) {
  const sql = db();
  if (!sql) return;
  try {
    await sql`insert into payment_events (razorpay_order_id, razorpay_payment_id, subscription_id, event, source, amount, payload)
              values (${e.orderId ?? null}, ${e.paymentId ?? null}, ${e.subscriptionId ?? null}, ${e.event}, ${e.source}, ${e.amount ?? null}, ${e.payload ? sql.json(e.payload as never) : null})`;
  } catch (err) { console.error("payment event log failed", (err as Error).message); }
}

export async function recordPaymentIntent(entity: Entity, id: string, rzpOrderId: string, amount: number, currency = "INR", coupon?: string | null) {
  const sql = db();
  if (!sql) return;
  const attribution = await readAttribution(coupon ? { coupon } : {});
  await sql`insert into payments (entity_type, entity_id, razorpay_order_id, amount, currency, attribution)
            values (${entity}, ${id}, ${rzpOrderId}, ${amount}, ${currency}, ${attribution ? sql.json(attribution) : null})
            on conflict (razorpay_order_id) do nothing`;
  await logPaymentEvent({ orderId: rzpOrderId, event: "order.created", source: "system", amount, payload: { entity, id, currency } });
}

/**
 * Marks an entity paid. Idempotent — safe to call from both the checkout callback and the webhook.
 * Verifies that the Razorpay order id belongs to this entity before changing anything.
 */
export async function markPaid(entity: Entity, id: string, rzpOrderId: string, rzpPaymentId: string, raw?: unknown, source: "checkout" | "webhook" | "reconcile" = "checkout") {
  const sql = db();
  if (!sql) return { ok: false as const, reason: "no-db" };
  const table = TABLE[entity];
  const rows = await sql.unsafe(`select * from ${table} where id = $1 and razorpay_order_id = $2 limit 1`, [id, rzpOrderId]);
  const row = rows[0] as Record<string, unknown> | undefined;
  if (!row) return { ok: false as const, reason: "not-found" };
  if (row.payment_status === "paid") { await logPaymentEvent({ orderId: rzpOrderId, paymentId: rzpPaymentId, event: "duplicate.ignored", source }); return { ok: true as const, already: true, row }; }

  const nextStatus = entity === "order" ? "paid" : entity === "report" ? "in_preparation" : entity === "membership" ? "active" : "confirmed";
  await sql.begin(async (tx) => {
    await tx.unsafe(`update ${table} set payment_status = 'paid', status = $1, razorpay_payment_id = $2, updated_at = now() where id = $3`, [nextStatus, rzpPaymentId, id]);
    if (entity === "membership") {
      await tx`update memberships m set starts_at = now(), expires_at = now() + (p.duration_days || ' days')::interval
               from membership_plans p where m.id = ${id} and p.code = m.plan_code`;
    }
    await tx`update payments set status = 'captured', razorpay_payment_id = ${rzpPaymentId}, raw = ${raw ? tx.json(raw as never) : null}, updated_at = now()
             where razorpay_order_id = ${rzpOrderId}`;
    if (entity === "order") {
      const items = (row.items as { kind: string; slug: string }[]) ?? [];
      for (const it of items.filter((i) => i.kind === "course")) {
        await tx`insert into enrolments (order_id, course_slug, name, email, phone) values (${id}, ${it.slug}, ${row.name as string}, ${row.email as string}, ${row.phone as string})
                 on conflict (order_id, course_slug) do nothing`;
      }
      // Quantity-tracked stock goes down only once the payment is captured
      for (const it of items.filter((i) => i.kind === "product") as { slug: string; qty?: number }[]) {
        await tx`update product_overrides set stock_qty = greatest(stock_qty - ${it.qty ?? 1}, 0), updated_at = now() where slug = ${it.slug} and stock_qty is not null`;
      }
      if (row.coupon_code) {
        await tx`update coupons set used_count = used_count + 1 where code = ${row.coupon_code as string}`;
        await tx`insert into coupon_redemptions (code, entity, entity_id, email, discount, currency) values (${row.coupon_code as string}, 'order', ${id}, ${row.email as string}, ${row.discount as string}, ${(row.currency as string) ?? "INR"})
                 on conflict do nothing`;
      }
    }
  });

  await logPaymentEvent({ orderId: rzpOrderId, paymentId: rzpPaymentId, event: "payment.captured", source, amount: Number(row.amount ?? row.total ?? 0), payload: { entity, id } });
  if (entity === "order") invalidatePrices();
  try { await ensureInvoice(entity, id); } catch (e) { console.error("invoice failed", id, (e as Error).message); }
  try {
    const [pay] = await sql<{ attribution: { ga_cid?: string; coupon?: string } | null }[]>`select attribution from payments where razorpay_order_id = ${rzpOrderId}`;
    const items = entity === "order" ? ((row.items as { kind: string; slug: string; name: string; qty: number; unitPrice?: number }[]) ?? []).map((i) => ({ id: i.slug, name: i.name, price: Number(i.unitPrice ?? 0), quantity: i.qty }))
      : [{ id: String(row.service_slug ?? row.report_code ?? row.plan_code ?? entity), name: String(row.service_slug ?? row.report_code ?? row.plan_code ?? entity), price: Number(row.amount ?? 0), quantity: 1 }];
    await trackPurchase({ transactionId: id, value: Number(row.amount ?? row.total ?? 0), currency: String(row.currency ?? "INR"), clientId: pay?.attribution?.ga_cid, coupon: pay?.attribution?.coupon ?? (row.coupon_code as string | undefined), category: entity, items });
  } catch { /* analytics is best-effort */ }
  if (entity === "report") { try { const { generateAutomatedReport } = await import("./reports"); await generateAutomatedReport(id); } catch (e) { console.error("appendix generation failed", id, (e as Error).message); } }
  // notification (best effort)
  const amount = Number(row.amount ?? row.total ?? 0);
  const inr = (n: number) => formatMoney(n, String(row.currency ?? "INR"));
  if (entity === "consultation") {
    const svc = getService(String(row.service_slug));
    await notify("booking", {
      id, email: String(row.email), name: String(row.name), title: "Your consultation is confirmed",
      rows: [["Service", svc?.title ?? String(row.service_slug)], ["Format", `${row.call_type} · ${row.duration_minutes} min · ${row.urgency}`], ["Slot (IST)", `${String(row.slot_date).slice(0, 10)} ${row.slot_time}`], ["Amount paid", inr(amount)]],
      customerFooter: "Guruji will study your Janma Kundli before the session and connect with you at the appointed time. To reschedule (up to 24 hours before), WhatsApp us with your booking ID.",
    });
  } else if (entity === "order") {
    const items = (row.items as { kind: string; slug: string; name: string; qty: number }[]) ?? [];
    await notify("order", {
      id, email: String(row.email), name: String(row.name), title: "Your order is confirmed",
      rows: [["Items", items.map((i) => `${i.name} × ${i.qty}`).join(", ")], ["Total paid", inr(amount)]],
      customerFooter: items.some((i) => i.kind === "course" && getCourse(i.slug)) ? "Your course access details will be shared by the Academy team." : "We will share tracking details once your consecrated items are dispatched.",
    });
  } else if (entity === "report") {
    await notify("service", { id, email: String(row.email), name: String(row.name), title: "Your report order is confirmed", rows: [["Report", String(row.report_code)], ["Amount paid", `${row.currency} ${amount}`]],
      customerFooter: "Guruji is preparing your report. You will receive a secure download link by email as soon as it is ready, and it will appear in your account." });
  } else if (entity === "membership") {
    await notify("service", { id, email: String(row.email), name: String(row.name), title: "Your membership is active", rows: [["Plan", String(row.plan_code)], ["Amount paid", `${row.currency} ${amount}`]],
      customerFooter: "Sign in to your Astro Raj account with this email to see your membership benefits." });
  } else {
    await notify("service", { id, email: String(row.email), name: String(row.name), title: "Your booking payment is received", rows: [["Service", String(row.service_slug)], ["Amount paid", inr(amount)]] });
  }
  return { ok: true as const, already: false, row };
}
