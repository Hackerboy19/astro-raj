import "server-only";
import crypto from "node:crypto";

/** Razorpay REST integration (https://razorpay.com/docs/api/). Amounts are in paise. */
const KEY_ID = () => process.env.RAZORPAY_KEY_ID ?? "";
const KEY_SECRET = () => process.env.RAZORPAY_KEY_SECRET ?? "";

export const razorpayEnabled = () => Boolean(KEY_ID() && KEY_SECRET());
export const publicKeyId = () => KEY_ID();

/** Overridable for automated tests against a mock gateway; always https://api.razorpay.com in production. */
const API = () => (process.env.NODE_ENV !== "production" || process.env.RAZORPAY_API_BASE_ALLOW === "1" ? process.env.RAZORPAY_API_BASE : undefined) ?? "https://api.razorpay.com";
const auth = () => "Basic " + Buffer.from(`${KEY_ID()}:${KEY_SECRET()}`).toString("base64");

export async function createRazorpayOrder(amount: number, receipt: string, notes: Record<string, string>, currency = "INR") {
  const r = await fetch(`${API()}/v1/orders`, {
    method: "POST",
    headers: { Authorization: auth(), "Content-Type": "application/json" },
    body: JSON.stringify({ amount: Math.round(amount * 100), currency, receipt: receipt.slice(0, 40), notes }),
    cache: "no-store",
  });
  const data = await r.json();
  if (!r.ok) throw new Error(`Razorpay order failed: ${data?.error?.description ?? r.status}`);
  return data as { id: string; amount: number; currency: string; receipt: string; status: string };
}

/** Checkout handler signature: HMAC_SHA256(order_id + "|" + payment_id, key_secret). */
export function verifyPaymentSignature(orderId: string, paymentId: string, signature: string) {
  const expected = crypto.createHmac("sha256", KEY_SECRET()).update(`${orderId}|${paymentId}`).digest("hex");
  return safeEqual(expected, signature);
}

/** Webhook signature: HMAC_SHA256(raw_body, webhook_secret). */
export function verifyWebhookSignature(rawBody: string, signature: string) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) return false;
  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  return safeEqual(expected, signature);
}

export async function fetchPayment(paymentId: string) {
  const r = await fetch(`${API()}/v1/payments/${encodeURIComponent(paymentId)}`, { headers: { Authorization: auth() }, cache: "no-store" });
  if (!r.ok) throw new Error("Could not fetch payment");
  return (await r.json()) as { id: string; order_id: string; amount: number; status: string; method: string };
}

export async function refundPayment(paymentId: string, amountInr?: number) {
  const r = await fetch(`${API()}/v1/payments/${encodeURIComponent(paymentId)}/refund`, {
    method: "POST",
    headers: { Authorization: auth(), "Content-Type": "application/json" },
    body: JSON.stringify(amountInr ? { amount: Math.round(amountInr * 100) } : {}),
    cache: "no-store",
  });
  const data = await r.json();
  if (!r.ok) throw new Error(data?.error?.description ?? "Refund failed");
  return data as { id: string; amount: number; status: string };
}

/** All payment attempts on an order — used to reconcile orders whose checkout callback and webhook never arrived. */
export async function fetchOrderPayments(orderId: string) {
  const r = await fetch(`${API()}/v1/orders/${encodeURIComponent(orderId)}/payments`, { headers: { Authorization: auth() }, cache: "no-store" });
  if (!r.ok) throw new Error(`Could not fetch payments for ${orderId}`);
  return ((await r.json()) as { items: { id: string; order_id: string; amount: number; currency: string; status: string; method?: string }[] }).items;
}

/* ---------- Subscriptions (https://razorpay.com/docs/api/payments/subscriptions/) ----------
 * Requires Subscriptions to be enabled on the Razorpay account and a plan created there (plan_xxx).
 * Enabled in this app only when RAZORPAY_SUBSCRIPTIONS=1. */
export const subscriptionsEnabled = () => razorpayEnabled() && process.env.RAZORPAY_SUBSCRIPTIONS === "1";

export async function createSubscription(planId: string, totalCount: number, notes: Record<string, string>) {
  const r = await fetch(`${API()}/v1/subscriptions`, {
    method: "POST", headers: { Authorization: auth(), "Content-Type": "application/json" },
    body: JSON.stringify({ plan_id: planId, total_count: totalCount, customer_notify: 1, notes }), cache: "no-store",
  });
  const data = await r.json();
  if (!r.ok) throw new Error(`Razorpay subscription failed: ${data?.error?.description ?? r.status}`);
  return data as { id: string; status: string; plan_id: string; short_url?: string };
}

export async function cancelSubscription(subscriptionId: string, atCycleEnd = true) {
  const r = await fetch(`${API()}/v1/subscriptions/${encodeURIComponent(subscriptionId)}/cancel`, {
    method: "POST", headers: { Authorization: auth(), "Content-Type": "application/json" },
    body: JSON.stringify({ cancel_at_cycle_end: atCycleEnd ? 1 : 0 }), cache: "no-store",
  });
  const data = await r.json();
  if (!r.ok) throw new Error(data?.error?.description ?? "Cancellation failed");
  return data as { id: string; status: string; current_end?: number };
}

/** Subscription checkout signature: HMAC_SHA256(payment_id + "|" + subscription_id, key_secret). */
export function verifySubscriptionSignature(paymentId: string, subscriptionId: string, signature: string) {
  const expected = crypto.createHmac("sha256", KEY_SECRET()).update(`${paymentId}|${subscriptionId}`).digest("hex");
  return safeEqual(expected, signature);
}

function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a), bb = Buffer.from(b ?? "");
  return ab.length === bb.length && crypto.timingSafeEqual(ab, bb);
}
