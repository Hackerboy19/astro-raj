import "server-only";

/**
 * Server-side GA4 purchase event (Measurement Protocol). Sent only after the payment is verified on the server,
 * so GA4 revenue cannot be inflated by abandoned or failed checkouts. Needs NEXT_PUBLIC_GA_ID + GA4_API_SECRET.
 */
export async function trackPurchase(p: { transactionId: string; value: number; currency: string; clientId?: string; category: string; items: { id: string; name: string; price: number; quantity: number }[]; coupon?: string }) {
  const id = process.env.NEXT_PUBLIC_GA_ID, secret = process.env.GA4_API_SECRET;
  if (!id || !secret) return false;
  const clientId = p.clientId || `${Math.floor(Math.random() * 1e9)}.${Math.floor(Date.now() / 1000)}`;
  try {
    const r = await fetch(`https://www.google-analytics.com/mp/collect?measurement_id=${id}&api_secret=${secret}`, {
      method: "POST",
      body: JSON.stringify({
        client_id: clientId,
        events: [{ name: "purchase", params: { transaction_id: p.transactionId, value: p.value, currency: p.currency, coupon: p.coupon, item_category: p.category,
          items: p.items.map((i) => ({ item_id: i.id, item_name: i.name, price: i.price, quantity: i.quantity, item_category: p.category })) } }],
      }),
    });
    return r.ok;
  } catch { return false; }
}
