import { requireAdmin } from "@/lib/admin/auth";
import { AdminHeader, DbNotice, Stat, Table, Td } from "@/components/admin/ui";
import { q } from "@/lib/admin/queries";
import { getProduct, getService } from "@/lib/content";
import { formatMoney } from "@/lib/currency";

export const metadata = { title: "Analytics" };

export default async function Analytics() {
  await requireAdmin("analytics");
  const monthly = await q<{ m: string; entity_type: string; currency: string; net: string }>(`
    select to_char(date_trunc('month', p.created_at at time zone 'Asia/Kolkata'), 'Mon YYYY') m, p.entity_type, coalesce(o.currency, c.currency, r.currency, ms.currency, 'INR') currency, sum(p.amount - p.refunded_amount) net
    from payments p left join orders o on o.id = p.entity_id left join consultation_bookings c on c.id = p.entity_id left join report_orders r on r.id = p.entity_id left join memberships ms on ms.id = p.entity_id
    where p.status in ('captured','partially_refunded') and p.created_at > now() - interval '12 months'
    group by 1, 2, 3, date_trunc('month', p.created_at at time zone 'Asia/Kolkata') order by date_trunc('month', p.created_at at time zone 'Asia/Kolkata') desc`);
  const funnel = await q<{ created: number; paid: number; requests: number }>(`select count(*)::int created, count(*) filter (where payment_status = 'paid')::int paid, count(*) filter (where status = 'request')::int requests from consultation_bookings where created_at > now() - interval '30 days'`);
  const byService = await q<{ service_slug: string; n: number; paid: number }>(`select service_slug, count(*)::int n, count(*) filter (where payment_status='paid')::int paid from consultation_bookings group by 1 order by 2 desc limit 10`);
  const byFormat = await q<{ f: string; n: number }>(`select coalesce(call_type || ' · ' || duration_minutes || 'm · ' || urgency, 'in-person') f, count(*)::int n from consultation_bookings group by 1 order by 2 desc`);
  const topProducts = await q<{ slug: string; qty: number }>(`select i->>'slug' slug, sum((i->>'qty')::int)::int qty from orders, jsonb_array_elements(items) i where payment_status = 'paid' and i->>'kind' = 'product' group by 1 order by 2 desc limit 10`);
  const countries = await q<{ country: string; n: number }>(`select coalesce(nullif(country,''),'—') country, count(*)::int n from customers group by 1 order by 2 desc limit 10`);
  const referrals = await q<{ code: string; referrer_email: string; uses: number; discount: string }>(`select c.code, c.referrer_email, count(r.id)::int uses, coalesce(sum(r.discount),0) discount from coupons c left join coupon_redemptions r on r.code = c.code where c.referrer_email is not null group by 1,2 order by 3 desc limit 10`);
  const f = funnel.rows[0];
  return (
    <>
      <AdminHeader title="Analytics" sub="First-party business analytics from the database. Traffic & acquisition analytics remain in Google Analytics 4." />
      <DbNotice error={monthly.error} />
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Consultation bookings · 30d" value={f?.created ?? 0} />
        <Stat label="Paid · 30d" value={f?.paid ?? 0} sub={f?.created ? `${Math.round((f.paid / f.created) * 100)}% booking → payment` : undefined} />
        <Stat label="Requests awaiting team · 30d" value={f?.requests ?? 0} />
      </div>
      <div className="mt-8 grid gap-6 xl:grid-cols-2">
        <section><h2 className="mb-3 font-[family-name:var(--font-display)] text-2xl">Net revenue by month</h2>
          <Table head={["Month", "Stream", "Net"]} empty={!monthly.rows.length}>{monthly.rows.map((r, i) => <tr key={i}><Td>{r.m}</Td><Td>{r.entity_type}</Td><Td>{formatMoney(Number(r.net), r.currency)}</Td></tr>)}</Table></section>
        <section><h2 className="mb-3 font-[family-name:var(--font-display)] text-2xl">Consultations by service</h2>
          <Table head={["Service", "Bookings", "Paid"]} empty={!byService.rows.length}>{byService.rows.map((r) => <tr key={r.service_slug}><Td>{getService(r.service_slug)?.title ?? r.service_slug}</Td><Td>{r.n}</Td><Td>{r.paid}</Td></tr>)}</Table></section>
        <section><h2 className="mb-3 font-[family-name:var(--font-display)] text-2xl">Formats chosen</h2>
          <Table head={["Format", "Bookings"]} empty={!byFormat.rows.length}>{byFormat.rows.map((r) => <tr key={r.f}><Td>{r.f}</Td><Td>{r.n}</Td></tr>)}</Table></section>
        <section><h2 className="mb-3 font-[family-name:var(--font-display)] text-2xl">Top products (units sold)</h2>
          <Table head={["Product", "Units"]} empty={!topProducts.rows.length}>{topProducts.rows.map((r) => <tr key={r.slug}><Td>{getProduct(r.slug)?.name ?? r.slug}</Td><Td>{r.qty}</Td></tr>)}</Table></section>
        <section><h2 className="mb-3 font-[family-name:var(--font-display)] text-2xl">Customers by country</h2>
          <Table head={["Country", "Customers"]} empty={!countries.rows.length}>{countries.rows.map((r) => <tr key={r.country}><Td>{r.country}</Td><Td>{r.n}</Td></tr>)}</Table></section>
        <section><h2 className="mb-3 font-[family-name:var(--font-display)] text-2xl">Referrals</h2>
          <Table head={["Code", "Referrer", "Uses", "Discount given"]} empty={!referrals.rows.length}>{referrals.rows.map((r) => <tr key={r.code}><Td className="font-mono text-gold">{r.code}</Td><Td className="text-xs">{r.referrer_email}</Td><Td>{r.uses}</Td><Td>{formatMoney(Number(r.discount))}</Td></tr>)}</Table></section>
      </div>
    </>
  );
}
