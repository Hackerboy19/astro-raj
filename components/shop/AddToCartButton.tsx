"use client";
import { useState } from "react";
import { Check, Plus, ShoppingBag } from "lucide-react";
import { useCart, type CartLine } from "@/lib/cart";

export default function AddToCartButton({
  line, compact, disabled, label = "Add to Cart", qty = 1, className = "",
}: { line: Omit<CartLine, "qty">; compact?: boolean; disabled?: boolean; label?: string; qty?: number; className?: string }) {
  const { add } = useCart();
  const [done, setDone] = useState(false);
  const onClick = () => { add(line, qty); setDone(true); window.setTimeout(() => setDone(false), 1600); };

  if (compact) {
    return (
      <button type="button" onClick={onClick} disabled={disabled} aria-label={`Add ${line.name} to cart`}
        className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-gold/40 text-gold transition duration-200 hover:bg-terracotta hover:text-card active:scale-95 disabled:opacity-40">
        {done ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
      </button>
    );
  }
  return (
    <button type="button" onClick={onClick} disabled={disabled} className={`btn-gold ${className}`}>
      {done ? <Check className="h-4 w-4" /> : <ShoppingBag className="h-4 w-4" />}
      {disabled ? "Currently Unavailable" : done ? "Added" : label}
    </button>
  );
}
