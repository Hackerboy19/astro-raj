"use client";
import Image from "next/image";
import Link from "next/link";
import { Minus, Plus, Trash2 } from "lucide-react";
import { useCart } from "@/lib/cart";
import { inr } from "@/lib/format";

export default function CartView() {
  const { lines, ready, setQty, remove, subtotal } = useCart();
  if (!ready) return <div className="card-cosmic h-64 animate-pulse" />;
  if (!lines.length) return (
    <div className="card-cosmic p-10 text-center">
      <p className="text-lavender">Your cart is currently empty. Explore our courses or sacred shop to add items.</p>
      <div className="mt-6 flex justify-center gap-3"><Link href="/shop" className="btn-gold">Visit the Shop</Link><Link href="/courses" className="btn-ghost">Browse Courses</Link></div>
    </div>
  );
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
      <ul className="card-cosmic divide-y divide-gold/10 p-2 sm:p-4">
        {lines.map((l) => (
          <li key={l.kind + l.slug} className="flex gap-4 p-4">
            <Link href={`/${l.kind === "course" ? "courses" : "shop"}/${l.slug}`} className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-gold/15">{l.image && <Image src={l.image} alt={l.name} fill sizes="96px" className="object-cover" />}</Link>
            <div className="flex flex-1 flex-col">
              <Link href={`/${l.kind === "course" ? "courses" : "shop"}/${l.slug}`} className="font-medium hover:text-gold">{l.name}</Link>
              <span className="mt-1 text-sm text-gold-bright">{inr(l.price)}</span>
              <div className="mt-auto flex items-center justify-between pt-3">
                {l.kind === "product" ? (
                  <div className="flex items-center rounded-full border border-gold/25">
                    <button aria-label="Decrease quantity" onClick={() => setQty(l.kind, l.slug, l.qty - 1)} className="grid h-9 w-9 place-items-center text-gold"><Minus className="h-3.5 w-3.5" /></button>
                    <span className="w-6 text-center text-sm">{l.qty}</span>
                    <button aria-label="Increase quantity" onClick={() => setQty(l.kind, l.slug, l.qty + 1)} className="grid h-9 w-9 place-items-center text-gold"><Plus className="h-3.5 w-3.5" /></button>
                  </div>
                ) : <span className="chip">Course enrolment</span>}
                <button onClick={() => remove(l.kind, l.slug)} aria-label={`Remove ${l.name}`} className="text-lavender hover:text-danger"><Trash2 className="h-4 w-4" /></button>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <aside className="card-cosmic h-fit p-6 lg:sticky lg:top-28">
        <div className="flex justify-between"><span className="text-lavender">Subtotal</span><span className="font-[family-name:var(--font-display)] text-2xl text-gold-bright">{inr(subtotal)}</span></div>
        <p className="mt-2 text-xs text-lavender">Shipping and coupons are applied at checkout. Prices are re-verified securely on our server.</p>
        <Link href="/checkout" className="btn-gold mt-6 w-full">Proceed to Checkout</Link>
        <Link href="/shop" className="mt-3 block text-center text-sm text-gold hover:underline">Continue shopping</Link>
      </aside>
    </div>
  );
}
