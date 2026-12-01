"use client";
import MarketingOptIn, { useOptIn } from "@/components/ui/MarketingOptIn";
import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Lock, ShieldCheck, Tag } from "lucide-react";
import { useCart } from "@/lib/cart";
import { inr } from "@/lib/format";
import { payWithRazorpay, verifyPayment } from "@/lib/razorpay-client";

type Quote = { subtotal: number; shipping: number; discount: number; total: number; couponMessage?: string; needsShippingQuote: boolean; problems: string[] };

export default function Checkout() {
  const { lines, ready, clear } = useCart();
  const router = useRouter();
  const hasPhysical = lines.some((l) => l.kind === "product");
  const [f, setF] = useState({ name: "", email: "", phone: "", line1: "", line2: "", city: "", state: "", postalCode: "", country: "India", notes: "" });
  const [coupon, setCoupon] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState("");
  const [consent, setConsent] = useState(false);
  const [optIn, setOptIn] = useOptIn();
  const [quote, setQuote] = useState<Quote | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF((p) => ({ ...p, [k]: e.target.value }));
  const items = lines.map((l) => ({ kind: l.kind, slug: l.slug, qty: l.qty }));

  useEffect(() => {
    if (!ready || !lines.length) return;
    const ctrl = new AbortController();
    fetch("/api/orders?quote=1", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items, coupon: appliedCoupon, country: f.country }), signal: ctrl.signal })
      .then((r) => r.json()).then((q) => q.subtotal !== undefined && setQuote(q)).catch(() => {});
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, JSON.stringify(items), appliedCoupon, f.country]);

  if (!ready) return <div className="card-cosmic h-96 animate-pulse" />;
  if (!lines.length) return (
    <div className="card-cosmic mx-auto max-w-xl p-10 text-center">
      <h2 className="display-md">Your cart is empty</h2>
      <p className="mt-3 text-lavender">Explore our courses or sacred shop to add items.</p>
      <div className="mt-6 flex justify-center gap-3"><Link href="/shop" className="btn-gold">Visit the Shop</Link><Link href="/courses" className="btn-ghost">Browse Courses</Link></div>
    </div>
  );

  async function placeOrder(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr(""); setErrors({});
    try {
      const body = {
        items, name: f.name, email: f.email, phone: f.phone, coupon: appliedCoupon, notes: f.notes, consent, ...optIn,
        address: hasPhysical ? { line1: f.line1, line2: f.line2, city: f.city, state: f.state, postalCode: f.postalCode, country: f.country } : undefined,
      };
      const r = await fetch("/api/orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const d = await r.json();
      if (!r.ok) { setErr(d.error); setErrors(d.fields ?? {}); return; }
      if (d.payment) {
        const res = await payWithRazorpay({ ...d.payment, description: `Order ${d.id}`, prefill: { name: f.name, email: f.email, contact: f.phone } });
        await verifyPayment("order", d.id, res);
        clear();
        router.push(`/order-confirmation?id=${encodeURIComponent(d.id)}&paid=1`);
      } else {
        clear();
        router.push(`/order-confirmation?id=${encodeURIComponent(d.id)}&status=${encodeURIComponent(d.status ?? "received")}`);
      }
    } catch (e2) { setErr((e2 as Error).message); } finally { setBusy(false); }
  }

  const input = (k: keyof typeof f, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div><label htmlFor={`co-${k}`} className="label">{label}</label><input id={`co-${k}`} className="input" value={f[k]} onChange={set(k)} {...props} />{errors[k] && <p role="alert" className="mt-1 text-xs text-danger">{errors[k]}</p>}</div>
  );

  return (
    <form onSubmit={placeOrder} className="grid gap-8 lg:grid-cols-[1fr_400px]" noValidate>
      <div className="space-y-6">
        <fieldset className="card-cosmic space-y-4 p-6 sm:p-8">
          <legend className="float-left mb-2 w-full font-[family-name:var(--font-display)] text-2xl">Contact</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            {input("name", "Full name", { autoComplete: "name", required: true })}
            {input("email", "Email", { type: "email", autoComplete: "email", required: true })}
            {input("phone", "Phone / WhatsApp", { type: "tel", autoComplete: "tel", required: true })}
          </div>
        </fieldset>
        {hasPhysical && (
          <fieldset className="card-cosmic space-y-4 p-6 sm:p-8">
            <legend className="float-left mb-2 w-full font-[family-name:var(--font-display)] text-2xl">Shipping address</legend>
            {errors.address && <p role="alert" className="text-xs text-danger">{errors.address}</p>}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">{input("line1", "Address line 1", { autoComplete: "address-line1" })}</div>
              <div className="sm:col-span-2">{input("line2", "Address line 2 (optional)", { autoComplete: "address-line2" })}</div>
              {input("city", "City", { autoComplete: "address-level2" })}
              {input("state", "State / Region", { autoComplete: "address-level1" })}
              {input("postalCode", "PIN / Postal code", { autoComplete: "postal-code" })}
              {input("country", "Country", { autoComplete: "country-name" })}
            </div>
            {quote?.needsShippingQuote && <p className="rounded-xl border border-gold/25 bg-gold/[0.06] p-3 text-xs text-gold-bright">International shipping is confirmed individually. Place your order request and we will share courier charges and a secure payment link.</p>}
          </fieldset>
        )}
        <div className="card-cosmic p-6 sm:p-8">
          <label htmlFor="co-notes" className="label">Order notes (optional)</label>
          <textarea id="co-notes" rows={3} className="input" value={f.notes} onChange={set("notes")} placeholder="e.g. ring size, preferred metal, name for energization" />
        </div>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-28 lg:self-start">
        <div className="card-cosmic p-6">
          <p className="font-[family-name:var(--font-display)] text-2xl">Order summary</p>
          <ul className="mt-4 divide-y divide-gold/10">
            {lines.map((l) => (
              <li key={l.kind + l.slug} className="flex gap-3 py-3">
                <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-gold/15">{l.image && <Image src={l.image} alt="" fill sizes="56px" className="object-cover" />}</span>
                <span className="flex-1 text-sm"><span className="line-clamp-2">{l.name}</span><span className="text-xs text-lavender">{l.kind === "course" ? "Course" : `Qty ${l.qty}`}</span></span>
                <span className="text-sm">{inr(l.price * l.qty)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex gap-2">
            <label className="relative flex-1"><span className="sr-only">Coupon code</span><Tag className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gold" /><input value={coupon} onChange={(e) => setCoupon(e.target.value.toUpperCase())} placeholder="Coupon code" className="input py-2.5 pl-9" /></label>
            <button type="button" onClick={() => setAppliedCoupon(coupon.trim())} className="btn-ghost px-4 py-2 text-xs">Apply</button>
          </div>
          {appliedCoupon && quote?.couponMessage && <p className={`mt-2 text-xs ${quote.discount > 0 ? "text-success" : "text-danger"}`}>{quote.couponMessage}</p>}
          <dl className="mt-5 space-y-2 border-t border-gold/10 pt-4 text-sm">
            <div className="flex justify-between"><dt className="text-lavender">Subtotal</dt><dd>{quote ? inr(quote.subtotal) : "…"}</dd></div>
            {!!quote?.discount && <div className="flex justify-between text-success"><dt>Discount</dt><dd>− {inr(quote.discount)}</dd></div>}
            {hasPhysical && <div className="flex justify-between"><dt className="text-lavender">Shipping</dt><dd>{quote?.needsShippingQuote ? "Quoted separately" : quote ? (quote.shipping ? inr(quote.shipping) : "Included") : "…"}</dd></div>}
            <div className="flex justify-between border-t border-gold/10 pt-3 text-base"><dt>Total</dt><dd className="font-[family-name:var(--font-display)] text-2xl text-gold-bright">{quote ? inr(quote.total) : "…"}</dd></div>
          </dl>
          {quote?.problems?.length ? <p role="alert" className="mt-3 text-xs text-danger">{quote.problems.join(". ")}</p> : null}
          <label className="mt-5 flex gap-2.5 text-xs text-lavender">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 accent-[#a95732]" />
            <span>I agree to the <Link href="/terms-and-conditions" className="text-gold underline">Terms</Link> and <Link href="/refund-policy" className="text-gold underline">Refund Policy</Link>.</span>
          </label>
          {errors.consent && <p role="alert" className="mt-1 text-xs text-danger">{errors.consent}</p>}
          <MarketingOptIn value={optIn} onChange={setOptIn} className="mt-3" />
          {err && <p role="alert" className="mt-4 rounded-xl border border-danger/40 bg-danger/10 p-3 text-sm text-danger">{err}</p>}
          <button type="submit" disabled={busy || !quote} className="btn-gold mt-5 w-full py-3.5">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
            {quote?.needsShippingQuote ? "Place Order Request" : `Pay ${quote ? inr(quote.total) : ""} Securely`}
          </button>
          <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-lavender"><ShieldCheck className="h-3.5 w-3.5 text-gold" />UPI · Cards · Net Banking · Wallets via Razorpay</p>
        </div>
      </aside>
    </form>
  );
}
