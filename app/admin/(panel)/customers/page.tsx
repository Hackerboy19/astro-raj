import { waDigits } from "@/lib/format";
import { requireAdmin } from "@/lib/admin/auth";
import { AdminHeader, DbNotice, Table, Td } from "@/components/admin/ui";
import { q, fmtDate } from "@/lib/admin/queries";
import { inr } from "@/lib/format";

export const metadata = { title: "Customers" };

export default async function Customers({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireAdmin("customers");
  const term = ((await searchParams).q ?? "").trim();
  const { rows, error } = await q(`
    select c.*,
      (select count(*) from consultation_bookings b where b.customer_id = c.id)::int as consultations,
      (select count(*) from service_bookings s where s.customer_id = c.id)::int as rituals,
      (select count(*) from orders o where o.customer_id = c.id)::int as orders,
      (select coalesce(sum(p.amount - p.refunded_amount),0) from payments p where p.status in ('captured','partially_refunded') and (
         p.entity_id in (select id from consultation_bookings where customer_id = c.id) or p.entity_id in (select id from service_bookings where customer_id = c.id) or p.entity_id in (select id from orders where customer_id = c.id))) as ltv,
      greatest((select max(created_at) from consultation_bookings where customer_id = c.id), (select max(created_at) from orders where customer_id = c.id), (select max(created_at) from service_bookings where customer_id = c.id)) as last_seen
    from customers c where ($1 = '' or c.name ilike '%'||$1||'%' or c.email ilike '%'||$1||'%' or c.phone ilike '%'||$1||'%')
    order by last_seen desc nulls last limit 300`, [term]);
  return (
    <>
      <AdminHeader title="Customers (CRM)" sub="One record per email across consultations, rituals and orders.">
        <form><input name="q" defaultValue={term} placeholder="Search…" className="input py-2 text-xs" /></form>
      </AdminHeader>
      <DbNotice error={error} />
      <Table head={["Customer", "Contact", "Country", "Consultations", "Rituals", "Orders", "Lifetime value", "Last activity"]} empty={!rows.length}>
        {rows.map((r) => (
          <tr key={String(r.id)}>
            <Td>{String(r.name)}<br /><span className="text-[11px] text-lavender">since {fmtDate(r.created_at)}</span></Td>
            <Td className="text-xs"><a href={`mailto:${r.email}`} className="hover:text-gold">{String(r.email)}</a><br /><a href={`https://wa.me/${waDigits(r.phone)}`} target="_blank" rel="noreferrer" className="text-lavender hover:text-gold">{String(r.phone ?? "")}</a></Td>
            <Td>{String(r.country ?? "—")}</Td>
            <Td>{String(r.consultations)}</Td><Td>{String(r.rituals)}</Td><Td>{String(r.orders)}</Td>
            <Td>{inr(Number(r.ltv))}</Td>
            <Td className="text-xs">{fmtDate(r.last_seen)}</Td>
          </tr>
        ))}
      </Table>
    </>
  );
}
