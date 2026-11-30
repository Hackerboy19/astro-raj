"use client";
/**
 * Client price layer: pages are statically rendered with published INR prices; after hydration this provider
 * swaps in the visitor's supported currency and any admin price changes (from /api/prices).
 */
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { formatMoney } from "@/lib/currency";

type Row = { amount: number; compareAt: number | null };
type Ctx = {
  currency: string; supported: { code: string; label: string }[]; ready: boolean;
  get: (key: string, inrFallback?: number | null, inrCompare?: number | null) => { amount: number; compareAt: number | null; currency: string } | null;
  setCurrency: (c: string) => Promise<void>;
};
const PriceCtx = createContext<Ctx | null>(null);

export function PriceProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ currency: string; supported: { code: string; label: string }[]; prices: Record<string, Row>; ready: boolean }>({ currency: "INR", supported: [{ code: "INR", label: "Indian Rupee" }], prices: {}, ready: false });

  const load = useCallback(async (currency?: string) => {
    try {
      const r = await fetch(`/api/prices${currency ? `?currency=${currency}` : ""}`);
      if (!r.ok) throw new Error();
      const d = await r.json();
      setState({ currency: d.currency, supported: d.supported, prices: d.prices, ready: true });
    } catch { setState((s) => ({ ...s, ready: true })); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const get = useCallback<Ctx["get"]>((key, inrFallback = null, inrCompare = null) => {
    const row = state.prices[key];
    if (row) return { ...row, currency: state.currency };
    if (state.currency === "INR" || !state.ready) return inrFallback == null ? null : { amount: inrFallback, compareAt: inrCompare, currency: "INR" };
    return inrFallback == null ? null : { amount: inrFallback, compareAt: inrCompare, currency: "INR" }; // not sold in this currency → charged in INR
  }, [state]);

  const setCurrency = useCallback(async (c: string) => {
    await fetch("/api/prices", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ currency: c }) });
    await load(c);
  }, [load]);

  return <PriceCtx.Provider value={{ currency: state.currency, supported: state.supported, ready: state.ready, get, setCurrency }}>{children}</PriceCtx.Provider>;
}

export function usePrices() {
  const c = useContext(PriceCtx);
  if (!c) throw new Error("usePrices must be used within PriceProvider");
  return c;
}

/** Renders a price for a catalogue key; SSR shows the INR fallback, then hydrates to the effective price. */
export function Money({ k, inr, compare, showCompare = true, className = "", compareClassName = "" }: { k: string; inr: number; compare?: number | null; showCompare?: boolean; className?: string; compareClassName?: string }) {
  const { get } = usePrices();
  const p = get(k, inr, compare ?? null) ?? { amount: inr, compareAt: compare ?? null, currency: "INR" };
  const off = p.compareAt && p.compareAt > p.amount ? Math.round(((p.compareAt - p.amount) / p.compareAt) * 100) : 0;
  return (
    <span className="inline-flex flex-wrap items-baseline gap-x-2">
      <span className={className}>{formatMoney(p.amount, p.currency)}</span>
      {showCompare && off > 0 && <><s className={compareClassName || "text-sm text-lavender/85"}>{formatMoney(p.compareAt!, p.currency)}</s><span className="text-xs font-semibold text-success">{off}% off</span></>}
    </span>
  );
}

export function CurrencySwitcher({ className = "" }: { className?: string }) {
  const { supported, currency, setCurrency } = usePrices();
  if (supported.length < 2) return null; // only shown when more than one currency is actually supported
  return (
    <label className={`inline-flex items-center gap-1 text-[11px] ${className}`}>
      <span className="sr-only">Currency</span>
      <select value={currency} onChange={(e) => setCurrency(e.target.value)} className="rounded-full border border-gold/25 bg-midnight/80 px-2 py-1 text-[11px] text-gold">
        {supported.map((c) => <option key={c.code} value={c.code}>{c.code}</option>)}
      </select>
    </label>
  );
}
