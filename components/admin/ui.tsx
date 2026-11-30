import Link from "next/link";
import type { ReactNode } from "react";

export function AdminHeader({ title, sub, children }: { title: string; sub?: string; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div><h1 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl">{title}</h1>{sub && <p className="mt-1 text-sm text-lavender">{sub}</p>}</div>
      {children}
    </div>
  );
}

export function DbNotice({ error }: { error?: string }) {
  if (!error) return null;
  return <div role="alert" className="mb-6 rounded-xl border border-gold/30 bg-gold/[0.06] p-4 text-sm text-gold-bright">{error}</div>;
}

export function Table({ head, children, empty }: { head: string[]; children: ReactNode; empty?: boolean }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-gold/15">
      <table className="w-full min-w-[760px] text-left text-sm">
        <thead className="bg-cosmic text-[11px] uppercase tracking-[0.12em] text-lavender"><tr>{head.map((h) => <th key={h} className="whitespace-nowrap px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-gold/10 align-top">{children}</tbody>
      </table>
      {empty && <p className="p-8 text-center text-sm text-lavender">Nothing here yet.</p>}
    </div>
  );
}

export function Td({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <td className={`px-4 py-3 ${className}`}>{children}</td>;
}

export function Badge({ v }: { v: string }) {
  const tone = /paid|confirmed|completed|delivered|captured|resolved|active/.test(v) ? "bg-success/15 text-success"
    : /cancel|refund|failed|spam/.test(v) ? "bg-danger/15 text-danger" : "bg-gold/15 text-gold-bright";
  return <span className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] ${tone}`}>{v.replace(/_/g, " ")}</span>;
}

export function Filters({ base, options, current, q }: { base: string; options: string[]; current?: string; q?: string }) {
  return (
    <form action={base} className="mb-5 flex flex-wrap items-center gap-2">
      <Link href={base} className={`rounded-full border px-3 py-1.5 text-xs ${!current ? "border-gold bg-gold text-midnight" : "border-gold/20 text-lavender"}`}>All</Link>
      {options.map((o) => (
        <Link key={o} href={`${base}?status=${o}`} className={`rounded-full border px-3 py-1.5 text-xs ${current === o ? "border-gold bg-gold text-midnight" : "border-gold/20 text-lavender"}`}>{o.replace(/_/g, " ")}</Link>
      ))}
      <input name="q" defaultValue={q} placeholder="Search name, email, phone, ID…" className="input ml-auto w-full max-w-xs py-2 text-xs" />
      {current && <input type="hidden" name="status" value={current} />}
    </form>
  );
}

export function Stat({ label, value, sub }: { label: string; value: ReactNode; sub?: string }) {
  return (
    <div className="card-cosmic p-5">
      <p className="text-[11px] uppercase tracking-[0.14em] text-lavender">{label}</p>
      <p className="mt-2 font-[family-name:var(--font-display)] text-3xl text-gold-bright">{value}</p>
      {sub && <p className="mt-1 text-xs text-lavender">{sub}</p>}
    </div>
  );
}
