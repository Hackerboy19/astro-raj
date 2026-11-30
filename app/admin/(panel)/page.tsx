import Link from "next/link";
import { AdminHeader, Badge, DbNotice, Stat, Table, Td } from "@/components/admin/ui";
import { q, fmtDateTime } from "@/lib/admin/queries";
import { inr } from "@/lib/format";
import { getService } from "@/lib/content";

export const metadata = { title: "Overview" };

export default async function AdminOverview() {
  const kpi = await q<{ revenue30: string; revenueAll: string; consult30: number; pendingReq: number; orders30: number; enquiriesNew: number; customers: number }>(`
    select
      coalesce((select sum(amount - refunded_amount) from payments where status in ('captured','partially_refunded') and created_at > now() - interval '30 days'),0) as "revenue30",
      coalesce((select sum(amount - refunded_amount) from payments where status in ('captured','partially_refunded')),0) as "revenueAll",
      (select count(*)::int from consultation_bookings where created_at > now() - interval '30 days') as "consult30",
      (select count(*)::int from consultation_bookings where status in ('request','pending_payment')) + (select count(*)::int from service_bookings where status = 'request') as "pendingReq",
      (select count(*)::int from orders where created_at > now() - interval '30 days') as "orders30",
      (select count(*)::int from enquiries where status = 'new') as "enquiriesNew",
      (select count(*)::int from customers) as "customers"`);
  const upcoming = await q(`select id, name, service_slug, call_type, duration_minutes, urgency, slot_date, slot_time, status from consultation_bookings
                            where slot_date >= (now() at time zone 'Asia/Kolkata')::date and status in ('confirmed','request','pending_payment') order by slot_date, slot_time limit 8`);
  const daily = await q<{ d: string; revenue: string }>(`select to_char(date_trunc('day', created_at at time zone 'Asia/Kolkata'), 'DD Mon') as d, sum(amount - refunded_amount) as revenue
                         from payments where status in ('captured','partially_refunded') and created_at > now() - interval '14 days' group by 1, date_trunc('day', created_at at time zone 'Asia/Kolkata') order by date_trunc('day', created_at at time zone 'Asia/Kolkata')`);
  const k = kpi.rows[0];
  const max = Math.max(1, ...daily.rows.map((r) => Number(r.revenue)));

  return (
    <>
      <AdminHeader title="Overview" sub="Live business data from the Astro Raj database." />
      <DbNotice error={kpi.error} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Revenue · 30 days" value={inr(Number(k?.revenue30 ?? 0))} sub={`All time ${inr(Number(k?.revenueAll ?? 0))}`} />
        <Stat label="Consultations · 30 days" value={k?.consult30 ?? 0} sub={`${k?.pendingReq ?? 0} awaiting confirmation`} />
        <Stat label="Orders · 30 days" value={k?.orders30 ?? 0} />
        <Stat label="Customers" value={k?.customers ?? 0} sub={`${k?.enquiriesNew ?? 0} new ${(k?.enquiriesNew ?? 0) === 1 ? "enquiry" : "enquiries"}`} />
      </div>
      <div className="mt-8 grid gap-6 xl:grid-cols-[1fr_1.3fr]">
        <section className="card-cosmic p-6">
          <h2 className="font-[family-name:var(--font-display)] text-2xl">Net revenue · last 14 days</h2>
          {daily.rows.length === 0 ? <p className="mt-6 text-sm text-lavender">No captured payments in this period.</p> : (
            <div className="mt-6 flex h-48 items-end gap-2" role="img" aria-label="Daily revenue bar chart">
              {daily.rows.map((r) => (
                <div key={r.d} className="flex h-full max-w-16 flex-1 flex-col items-center gap-1">
                  <div className="flex w-full flex-1 items-end">
                    <div className="w-full rounded-t-md bg-gradient-to-t from-gold-deep to-gold" style={{ height: `${Math.max(4, (Number(r.revenue) / max) * 100)}%` }} title={`${r.d}: ${inr(Number(r.revenue))}`} />
                  </div>
                  <span className="text-[10px] text-lavender">{r.d}</span>
                </div>
              ))}
            </div>
          )}
        </section>
        <section>
          <div className="mb-3 flex items-center justify-between"><h2 className="font-[family-name:var(--font-display)] text-2xl">Upcoming consultations</h2><Link href="/admin/bookings" className="text-xs text-gold">View all →</Link></div>
          <Table head={["Slot (IST)", "Client", "Service", "Format", "Status"]} empty={!upcoming.rows.length}>
            {upcoming.rows.map((r) => (
              <tr key={String(r.id)}>
                <Td className="whitespace-nowrap">{String(r.slot_date).slice(0, 10)} {String(r.slot_time)}</Td>
                <Td>{String(r.name)}<br /><span className="text-[11px] text-lavender">{String(r.id)}</span></Td>
                <Td>{getService(String(r.service_slug))?.title ?? String(r.service_slug)}</Td>
                <Td>{r.call_type ? `${r.call_type} · ${r.duration_minutes}m · ${r.urgency}` : "In-person"}</Td>
                <Td><Badge v={String(r.status)} /></Td>
              </tr>
            ))}
          </Table>
          <p className="mt-2 text-[11px] text-lavender">Updated {fmtDateTime(new Date().toISOString())}</p>
        </section>
      </div>
    </>
  );
}
