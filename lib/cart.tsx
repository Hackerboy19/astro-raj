"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type CartKind = "product" | "course";
export type CartLine = { kind: CartKind; slug: string; name: string; price: number; image: string; qty: number };

type Ctx = {
  lines: CartLine[];
  count: number;
  subtotal: number;
  open: boolean;
  setOpen: (v: boolean) => void;
  add: (line: Omit<CartLine, "qty">, qty?: number) => void;
  setQty: (kind: CartKind, slug: string, qty: number) => void;
  remove: (kind: CartKind, slug: string) => void;
  clear: () => void;
  ready: boolean;
};

const CartContext = createContext<Ctx | null>(null);
const KEY = "astroraj_cart_v2";

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is only readable after hydration
      if (raw) setLines(JSON.parse(raw));
      else {
        // migrate carts saved by the previous astroraj.org
        const old = localStorage.getItem("astroraj_cart");
        if (old) {
          const parsed = JSON.parse(old) as { product: { slug: string; name?: string; title?: string; price: number; images?: string[]; image?: string; curriculum?: unknown }; quantity: number }[];
          setLines(parsed.filter((l) => l?.product?.slug).map((l) => ({
            kind: l.product.curriculum ? "course" : "product", slug: l.product.slug, name: l.product.name ?? l.product.title ?? l.product.slug,
            price: l.product.price, image: l.product.images?.[0] ?? l.product.image ?? "", qty: Math.max(1, l.quantity || 1),
          })));
        }
      }
    } catch { /* ignore corrupted storage */ }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(KEY, JSON.stringify(lines)); } catch { /* storage full / private mode */ }
  }, [lines, ready]);

  const add = useCallback((line: Omit<CartLine, "qty">, qty = 1) => {
    setLines((prev) => {
      const i = prev.findIndex((l) => l.kind === line.kind && l.slug === line.slug);
      if (i >= 0) {
        const next = [...prev];
        next[i] = { ...next[i], qty: line.kind === "course" ? 1 : Math.min(next[i].qty + qty, 10) };
        return next;
      }
      return [...prev, { ...line, qty: line.kind === "course" ? 1 : qty }];
    });
    setOpen(true);
  }, []);
  const remove = useCallback((kind: CartKind, slug: string) => setLines((p) => p.filter((l) => !(l.kind === kind && l.slug === slug))), []);
  const setQty = useCallback((kind: CartKind, slug: string, qty: number) => {
    if (qty <= 0) return remove(kind, slug);
    setLines((p) => p.map((l) => (l.kind === kind && l.slug === slug ? { ...l, qty: kind === "course" ? 1 : Math.min(qty, 10) } : l)));
  }, [remove]);
  const clear = useCallback(() => setLines([]), []);

  const value = useMemo<Ctx>(() => ({
    lines, open, setOpen, add, setQty, remove, clear, ready,
    count: lines.reduce((a, l) => a + l.qty, 0),
    subtotal: lines.reduce((a, l) => a + l.price * l.qty, 0),
  }), [lines, open, add, setQty, remove, clear, ready]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const c = useContext(CartContext);
  if (!c) throw new Error("useCart must be used within CartProvider");
  return c;
}
