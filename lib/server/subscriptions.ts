import "server-only";
import { db } from "./db";
import { fetchPayment } from "./razorpay";
import { logPaymentEvent } from "./payments";
import { ensureInvoice } from "./invoices";
import { notify } from "./notify";

/**
 * Recurring memberships on Razorpay Subscriptions.
 *  - Access is granted only by a verified payment (checkout signature or a signed webhook) and lasts until
 *    `expires_at` (the paid period end). Renewals extend it; failed renewals mark the member past_due.
 *  - Cancelling stops future charges; access continues to the end of the period already paid for.
 */
export async function chargeSubscription(p: { subscriptionId: string; paymentId: string; amountPaise?: number; periodEnd?: number | null; source: "checkout" | "webhook" | "reconcile" }) {
  const sql = db();
  if (!sql) return { ok: false as const, reason: "no-db" };
  const [m] = await sql<{ id: string; plan_code: string; payment_status: string; name: string; email: string; amount: string; currency: string }[]>`
    select id, plan_code, payment_status, name, email, amount, currency from memberships where razorpay_subscription_id = ${p.subscriptionId}`;
  if (!m) return { ok: false as const, reason: "not-found" };
  // One payment id is applied once, however many times checkout + webhooks report it
  const [seen] = await sql`select 1 from payments where razorpay_payment_id = ${p.paymentId} and status = 'captured'`;
  if (seen) { await logPaymentEvent({ paymentId: p.paymentId, subscriptionId: p.subscriptionId, event: "duplicate.ignored", source: p.source }); return { ok: true as const, already: true, id: m.id }; }
  let orderId = `sub_${p.paymentId}`, amount = p.amountPaise != null ? p.amountPaise / 100 : Number(m.amount);
  try { const pay = await fetchPayment(p.paymentId); if (pay.order_id) orderId = pay.order_id; amount = pay.amount / 100; } catch { /* keep fallbacks */ }
  const first = m.payment_status !== "paid";
  await sql.begin(async (tx) => {
    await tx`update memberships m set payment_status = 'paid', status = 'active', razorpay_payment_id = ${p.paymentId},
               starts_at = coalesce(m.starts_at, now()),
               expires_at = greatest(coalesce(m.expires_at, now()), ${p.periodEnd ? new Date(p.periodEnd * 1000) : null}::timestamptz,
                                     case when ${p.periodEnd ?? null}::bigint is null then coalesce(m.expires_at, now()) + (pl.duration_days || ' days')::interval end),
               renewals = m.renewals + ${first ? 0 : 1}, updated_at = now()
             from membership_plans pl where m.id = ${m.id} and pl.code = m.plan_code`;
    await tx`insert into payments (entity_type, entity_id, razorpay_order_id, razorpay_payment_id, amount, currency, status, raw)
             values ('membership', ${m.id}, ${orderId}, ${p.paymentId}, ${amount}, ${m.currency}, 'captured', ${tx.json({ subscription: p.subscriptionId, via: p.source })})
             on conflict (razorpay_order_id) do update set status = 'captured', razorpay_payment_id = excluded.razorpay_payment_id, updated_at = now()`;
  });
  await logPaymentEvent({ orderId, paymentId: p.paymentId, subscriptionId: p.subscriptionId, event: first ? "subscription.activated" : "subscription.renewed", source: p.source, amount });
  if (first) {
    try { await ensureInvoice("membership", m.id); } catch { /* best effort */ }
    await notify("service", { id: m.id, email: m.email, name: m.name, title: "Your membership is active", rows: [["Plan", m.plan_code], ["Billing", "Renews automatically each period — cancel any time from your account"]],
      customerFooter: "Sign in to your Astro Raj account with this email to see your membership benefits." }).catch(() => undefined);
  }
  return { ok: true as const, already: false, id: m.id };
}

/** subscription.pending / halted (renewal failed) → past_due; cancelled / completed → no further renewals. */
export async function subscriptionStatus(subscriptionId: string, event: string) {
  const sql = db();
  if (!sql) return;
  const [m] = await sql<{ id: string; name: string; email: string }[]>`select id, name, email from memberships where razorpay_subscription_id = ${subscriptionId}`;
  if (!m) return;
  if (event === "subscription.pending" || event === "subscription.halted") {
    await sql`update memberships set status = 'past_due', updated_at = now() where id = ${m.id} and status = 'active'`;
    if (event === "subscription.halted")
      await notify("service", { id: m.id, email: m.email, name: m.name, title: "We could not renew your membership", rows: [["Membership", m.id]],
        customerFooter: "Your bank or card declined the renewal. Your benefits stay available until the end of the period already paid for. Renew from your account to continue." }).catch(() => undefined);
  } else if (event === "subscription.cancelled" || event === "subscription.completed") {
    await sql`update memberships set cancel_at_period_end = true, updated_at = now() where id = ${m.id}`;
  } else if (event === "subscription.activated" || event === "subscription.resumed") {
    await sql`update memberships set status = 'active', updated_at = now() where id = ${m.id} and payment_status = 'paid' and expires_at > now()`;
  }
  await logPaymentEvent({ subscriptionId, event, source: "webhook" });
}

/** The membership that currently grants access, if any — only paid, unexpired memberships count. */
export async function activeMembership(email: string) {
  const sql = db();
  if (!sql) return null;
  const [m] = await sql<{ id: string; plan_code: string; status: string; expires_at: Date; cancel_at_period_end: boolean; razorpay_subscription_id: string | null }[]>`
    select id, plan_code, status, expires_at, cancel_at_period_end, razorpay_subscription_id from memberships
    where email = ${email.toLowerCase()} and payment_status = 'paid' and status in ('active', 'past_due') and expires_at > now()
    order by expires_at desc limit 1`;
  return m ?? null;
}
