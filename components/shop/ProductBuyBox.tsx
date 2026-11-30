"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Minus, Plus, Zap } from "lucide-react";
import AddToCartButton from "./AddToCartButton";
import { useCart } from "@/lib/cart";

export default function ProductBuyBox({ product }: { product: { slug: string; name: string; price: number; image: string; inStock: boolean } }) {
  const [qty, setQty] = useState(1);
  const { add, setOpen } = useCart();
  const router = useRouter();
  const line = { kind: "product" as const, slug: product.slug, name: product.name, price: product.price, image: product.image };
  return (
    <div className="mt-8 flex flex-wrap items-center gap-3">
      <div className="flex items-center rounded-full border border-gold/30">
        <button aria-label="Decrease quantity" onClick={() => setQty((q) => Math.max(1, q - 1))} className="grid h-12 w-12 place-items-center text-gold"><Minus className="h-4 w-4" /></button>
        <span className="w-8 text-center" aria-live="polite" aria-label="Quantity">{qty}</span>
        <button aria-label="Increase quantity" onClick={() => setQty((q) => Math.min(10, q + 1))} className="grid h-12 w-12 place-items-center text-gold"><Plus className="h-4 w-4" /></button>
      </div>
      <AddToCartButton line={line} qty={qty} disabled={!product.inStock} className="flex-1 py-3.5 sm:flex-none sm:px-8" />
      <button type="button" disabled={!product.inStock} onClick={() => { add(line, qty); setOpen(false); router.push("/checkout"); }} className="btn-ghost flex-1 py-3.5 sm:flex-none"><Zap className="h-4 w-4" />Buy Now</button>
    </div>
  );
}
