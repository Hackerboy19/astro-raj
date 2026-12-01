"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

async function post(body: unknown) {
  const r = await fetch("/api/admin/action", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error ?? "Action failed");
}

function useAction() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [err, setErr] = useState("");
  const run = (body: unknown, confirmMsg?: string) => {
    if (confirmMsg && !window.confirm(confirmMsg)) return;
    setErr("");
    start(async () => { try { await post(body); router.refresh(); } catch (e) { setErr((e as Error).message); } });
  };
  return { run, pending, err };
}

export function StatusSelect({ entity, id, value, options }: { entity: "consultation" | "service" | "order" | "report" | "membership"; id: string; value: string; options: string[] }) {
  const { run, pending, err } = useAction();
  return (
    <span className="inline-flex flex-col">
      <span className="inline-flex items-center gap-1">
        <select aria-label={`Status for ${id}`} defaultValue={value} disabled={pending} onChange={(e) => run({ action: "status", entity, id, status: e.target.value })}
          className="rounded-lg border border-gold/20 bg-midnight px-2 py-1 text-xs">
          {options.map((o) => <option key={o} value={o}>{o.replace(/_/g, " ")}</option>)}
        </select>
        {pending && <Loader2 className="h-3 w-3 animate-spin text-gold" />}
      </span>
      {err && <span className="text-[10px] text-danger">{err}</span>}
    </span>
  );
}

export function PromptAction({ label, body, fields, confirm, className = "" }: { label: string; body: Record<string, unknown>; fields?: { key: string; label: string; type?: "number" | "text" }[]; confirm?: string; className?: string }) {
  const { run, pending, err } = useAction();
  return (
    <span className="inline-flex flex-col">
      <button type="button" disabled={pending} className={`rounded-lg border border-gold/30 px-2.5 py-1 text-xs text-gold hover:bg-gold/10 disabled:opacity-50 ${className}`}
        onClick={() => {
          const extra: Record<string, unknown> = {};
          for (const f of fields ?? []) {
            const v = window.prompt(f.label);
            if (v === null) return;
            extra[f.key] = f.type === "number" ? (v.trim() === "" ? undefined : Number(v)) : v;
          }
          run({ ...body, ...extra }, confirm);
        }}>
        {pending ? <Loader2 className="h-3 w-3 animate-spin" /> : label}
      </button>
      {err && <span className="text-[10px] text-danger">{err}</span>}
    </span>
  );
}

export function OverrideForm({ slug, price, inStock, stockQty, basePrice, baseInStock }: { slug: string; price: number | null; inStock: boolean | null; stockQty?: number | null; basePrice: number; baseInStock: boolean }) {
  const { run, pending, err } = useAction();
  const [p, setP] = useState(price != null ? String(price) : "");
  const [s, setS] = useState(inStock == null ? "default" : inStock ? "yes" : "no");
  const [q, setQ] = useState(stockQty != null ? String(stockQty) : "");
  return (
    <form className="flex flex-wrap items-center gap-2" onSubmit={(e) => { e.preventDefault(); run({ action: "override", slug, price: p ? Number(p) : null, inStock: s === "default" ? null : s === "yes", stockQty: q === "" ? null : Number(q) }); }}>
      <input aria-label="Price override" inputMode="decimal" placeholder={String(basePrice)} value={p} onChange={(e) => setP(e.target.value)} className="w-24 rounded-lg border border-gold/20 bg-midnight px-2 py-1 text-xs" />
      <select aria-label="Stock" value={s} onChange={(e) => setS(e.target.value)} className="rounded-lg border border-gold/20 bg-midnight px-2 py-1 text-xs">
        <option value="default">Catalogue ({baseInStock ? "in stock" : "out"})</option><option value="yes">In stock</option><option value="no">Out of stock</option>
      </select>
      <input aria-label="Quantity on hand" inputMode="numeric" placeholder="Qty (untracked)" value={q} onChange={(e) => setQ(e.target.value.replace(/\D/g, ""))} className="w-28 rounded-lg border border-gold/20 bg-midnight px-2 py-1 text-xs" />
      <button disabled={pending} className="rounded-lg border border-gold/30 px-2.5 py-1 text-xs text-gold">{pending ? "…" : "Save"}</button>
      {err && <span className="text-[10px] text-danger">{err}</span>}
    </form>
  );
}

export function CouponForm() {
  const { run, pending, err } = useAction();
  const [f, setF] = useState({ code: "", type: "percent", value: "10", appliesTo: "all", minAmount: "0", maxUses: "", expiresAt: "", referrerEmail: "", referrerName: "" });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF((p) => ({ ...p, [k]: e.target.value }));
  return (
    <form className="grid gap-3 sm:grid-cols-4 lg:grid-cols-8" onSubmit={(e) => { e.preventDefault(); run({ action: "coupon", code: f.code, type: f.type, value: Number(f.value), appliesTo: f.appliesTo, minAmount: Number(f.minAmount || 0), maxUses: f.maxUses ? Number(f.maxUses) : null, expiresAt: f.expiresAt || null, referrerEmail: f.referrerEmail || null, referrerName: f.referrerName || null }); }}>
      <input required placeholder="CODE" value={f.code} onChange={set("code")} className="input py-2 uppercase sm:col-span-2" />
      <select value={f.type} onChange={set("type")} className="input py-2"><option value="percent">% off</option><option value="flat">₹ off</option></select>
      <input required type="number" min="1" placeholder="Value" value={f.value} onChange={set("value")} className="input py-2" />
      <select value={f.appliesTo} onChange={set("appliesTo")} className="input py-2"><option value="all">All items</option><option value="products">Products</option><option value="courses">Courses</option></select>
      <input type="number" min="0" placeholder="Min ₹" value={f.minAmount} onChange={set("minAmount")} className="input py-2" />
      <input type="number" min="1" placeholder="Max uses" value={f.maxUses} onChange={set("maxUses")} className="input py-2" />
      <input type="date" value={f.expiresAt} onChange={set("expiresAt")} className="input py-2" aria-label="Expires" />
      <input type="email" placeholder="Referrer email (optional — makes it a referral code)" value={f.referrerEmail} onChange={set("referrerEmail")} className="input py-2 sm:col-span-2 lg:col-span-4" />
      <input placeholder="Referrer name" value={f.referrerName} onChange={set("referrerName")} className="input py-2 sm:col-span-2 lg:col-span-4" />
      <button disabled={pending} className="btn-gold py-2 sm:col-span-4 lg:col-span-8">{pending ? "Saving…" : "Create coupon"}</button>
      {err && <p className="text-xs text-danger sm:col-span-4">{err}</p>}
    </form>
  );
}

export function LogoutButton() {
  const router = useRouter();
  return <button onClick={async () => { await fetch("/api/admin/login", { method: "DELETE" }); router.replace("/admin/login"); }} className="text-xs text-lavender hover:text-gold">Sign out</button>;
}
