import Link from "next/link";
import { requireAdmin } from "@/lib/admin/auth";
import { AdminHeader, DbNotice, Stat, Table, Td } from "@/components/admin/ui";
import { revenueSummary } from "@/lib/admin/revenue";
import { formatMoney } from "@/lib/currency";

export const metadata = { title: "Revenue" };
export const dynamic = "force-dynamic";

const LABEL: Record<string, string> = { consultation: "Consultations", report: "Kundli reports", service: "Pooja & spiritual services", order: "Store & Academy orders", membership: "Memberships" };

export default async function Revenue({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  await requireAdmin("analytics");
  const days = [30, 90, 365].includes(Number((await searchParams).days)) ? Number((await searchParams).days) : 30;
  const r = await revenueSummary(days);
  const inr = r.totals.rows.find((t) => t.currency === "INR");
  const gross = Number(inr?.gross ?? 0), refunds = Number(inr?.refunds ?? 0), n = inr?.n ?? 0;
  const c = r.customers.rows[0];
  const max = Math.max(1, ...r.daily.rows.filter((d) => d.currency === "INR").map((d) => Number(d.net)));
  const money = (v: number, ccy = "INR") => formatMoney(v, ccy);
  return (
    <>
      <AdminHeader title="Revenue" sub="Every figure comes from Razorpay-confirmed payments recorded in the database (no estimates). Figures are per currency; INR shown in the headline.">
        <div className="flex gap-1">{[30, 90, 365].map((d) => <Link key={d} href={`?days=${d}`} className={`rounded-lg border px-3 py-1.5 text-xs ${d === days ? "border-gold bg-gold/10 text-gold" : "border-line text-lavender"}`}>{d === 365 ? "12 months" : `${d} days`}</Link>)}</div>
      </AdminHeader>
      <DbNotice error={r.totals.error} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label={`Gross revenue · ${days}d`} value={money(gross)} sub={`${n} paid transaction${n === 1 ? "" : "s"}`} />
        <Stat label="Refunds" value={money(refunds)} sub={gross ? `${((refunds / gross) * 100).toFixed(1)}% of gross` : undefined} />
        <Stat label="Net revenue" value={money(gross - refunds)} />
        <Stat label="Average order value" value={n ? money(gross / n) : "—"} />
        <Stat label="Paying customers (all time)" value={c?.buyers ?? 0} sub={c?.buyers ? `${Math.round(((c.repeat ?? 0) / c.buyers) * 100)}% repeat purchase rate` : undefined} />
        <Stat label={`New customers · ${days}d`} value={c?.new_in_period ?? 0} />
        <Stat label={`Returning customers · ${days}d`} value={c?.returning_in_period ?? 0} />
        <Stat label="Other currencies" value={r.totals.rows.filter((t) => t.currency !== "INR").map((t) => money(Number(t.gross) - Number(t.refunds), t.currency)).join(" · ") || "—"} />
      </div>

      <section className="card-cosmic mt-8 p-5">
        <h2 className="mb-4 font-[family-name:var(--font-display)] text-2xl">Net revenue · last 30 days (INR)</h2>
        {r.daily.rows.filter((d) => d.currency === "INR").length === 0 ? <p className="text-sm text-lavender">No confirmed payments in the last 30 days.</p> : (
          <div className="flex h-40 items-end gap-1" role="img" aria-label="Daily net revenue bar chart">
            {r.daily.rows.filter((d) => d.currency === "INR").map((d) => (
              <div key={d.d} className="group flex flex-1 flex-col items-center gap-1" title={`${d.d}: ${money(Number(d.net))}`}>
                <div className="w-full rounded-t bg-gradient-to-t from-gold-deep to-gold" style={{ height: `${Math.max(3, (Number(d.net) / max) * 140)}px` }} />
                <span className="text-[9px] text-lavender">{d.d.split(" ")[0]}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="mt-8 grid gap-6 xl:grid-cols-2">
        <section><h2 className="mb-3 font-[family-name:var(--font-display)] text-2xl">Revenue by category</h2>
          <Table head={["Category", "Paid", "Gross", "Refunds", "Net"]} empty={!r.byCat.rows.length}>
            {r.byCat.rows.map((x) => <tr key={x.category + x.currency}><Td>{LABEL[x.category] ?? x.category}</Td><Td>{x.n}</Td><Td>{money(Number(x.gross), x.currency)}</Td><Td>{money(Number(x.refunds), x.currency)}</Td><Td>{money(Number(x.gross) - Number(x.refunds), x.currency)}</Td></tr>)}
          </Table></section>
        <section><h2 className="mb-3 font-[family-name:var(--font-display)] text-2xl">Course vs product sales</h2>
          <Table head={["Line type", "Units", "Line revenue"]} empty={!r.orderSplit.rows.length}>
            {r.orderSplit.rows.map((x) => <tr key={x.kind + x.currency}><Td>{x.kind === "course" ? "Course sales (Academy)" : "Product sales (Sacred Store)"}</Td><Td>{x.units}</Td><Td>{money(Number(x.amount), x.currency)}</Td></tr>)}
          </Table><p className="mt-2 text-[11px] text-lavender">Line totals before order-level discounts and shipping.</p></section>
        <section><h2 className="mb-3 font-[family-name:var(--font-display)] text-2xl">Checkout conversion · {days}d</h2>
          <Table head={["Flow", "Started", "Paid", "Conversion"]} empty={!r.conv.rows.length}>
            {r.conv.rows.map((x) => <tr key={x.kind}><Td>{x.kind}</Td><Td>{x.created}</Td><Td>{x.paid}</Td><Td>{x.created ? `${Math.round((x.paid / x.created) * 100)}%` : "—"}</Td></tr>)}
          </Table></section>
        <section><h2 className="mb-3 font-[family-name:var(--font-display)] text-2xl">Campaign performance</h2>
          <Table head={["Source / medium", "Campaign", "Paid", "Net revenue"]} empty={!r.campaigns.rows.length}>
            {r.campaigns.rows.map((x, i) => <tr key={i}><Td>{x.source}{x.medium ? ` / ${x.medium}` : ""}</Td><Td className="text-xs">{x.campaign || "—"}</Td><Td>{x.n}</Td><Td>{money(Number(x.revenue), x.currency)}</Td></tr>)}
          </Table><p className="mt-2 text-[11px] text-lavender">From first-touch utm_* parameters captured on the site; Google/Meta ad clicks are recognised by gclid/fbclid.</p></section>
        <section className="xl:col-span-2"><h2 className="mb-3 font-[family-name:var(--font-display)] text-2xl">Coupons & referrals</h2>
          <Table head={["Code", "Referrer", "Uses", "Discount given", "Order revenue"]} empty={!r.coupons.rows.length}>
            {r.coupons.rows.map((x) => <tr key={x.code}><Td className="font-mono text-xs">{x.code}</Td><Td className="text-xs">{x.referrer ?? "—"}</Td><Td>{x.uses}</Td><Td>{money(Number(x.discount))}</Td><Td>{money(Number(x.revenue))}</Td></tr>)}
          </Table></section>
      </div>
    </>
  );
}
