"use client";
/** Loads Razorpay Checkout (https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/) and resolves with the signed response. */
type RzpResponse = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string; razorpay_subscription_id?: string };
type RzpOptions = {
  key: string; amount?: number; currency?: string; order_id?: string; subscription_id?: string; name: string; description: string; image?: string;
  prefill?: { name?: string; email?: string; contact?: string }; notes?: Record<string, string>; theme?: { color: string };
  handler: (r: RzpResponse) => void; modal?: { ondismiss?: () => void; confirm_close?: boolean };
};
declare global { interface Window { Razorpay?: new (o: RzpOptions) => { open: () => void; on: (e: string, cb: (x: { error: { description: string } }) => void) => void } } }

function loadScript(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Could not load the payment window. Check your connection and try again."));
    document.body.appendChild(s);
  });
}

export async function payWithRazorpay(p: { keyId: string; orderId?: string; subscriptionId?: string; amount: number; currency: string; description: string; prefill: RzpOptions["prefill"] }) {
  await loadScript();
  return new Promise<RzpResponse>((resolve, reject) => {
    const rzp = new window.Razorpay!({
      key: p.keyId, ...(p.subscriptionId ? { subscription_id: p.subscriptionId } : { amount: p.amount, currency: p.currency, order_id: p.orderId }), name: "Astro Raj", description: p.description,
      image: "/images/logo/logo-saffron.png", prefill: p.prefill, theme: { color: "#a95732" },
      handler: (r) => resolve(r),
      modal: { ondismiss: () => reject(new Error("Payment window closed. Your booking is saved — you can retry payment.")), confirm_close: true },
    });
    rzp.on("payment.failed", (e) => reject(new Error(e.error.description || "Payment failed")));
    rzp.open();
  });
}

export async function verifySubscription(id: string, r: RzpResponse) {
  const res = await fetch("/api/payments/verify-subscription", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, razorpay_payment_id: r.razorpay_payment_id, razorpay_subscription_id: r.razorpay_subscription_id, razorpay_signature: r.razorpay_signature }) });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || "We could not verify the payment. Please contact us with your reference.");
}

export async function verifyPayment(entity: "consultation" | "service" | "order" | "report" | "membership", id: string, r: RzpResponse) {
  const res = await fetch("/api/payments/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ entity, id, ...r }) });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || "We could not verify the payment. Please contact us with your reference.");
}
