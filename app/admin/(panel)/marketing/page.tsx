import { requireAdmin } from "@/lib/admin/auth";
import { AdminHeader, Badge, DbNotice, Stat, Table, Td } from "@/components/admin/ui";
import { RunAction } from "@/components/admin/AdminForms";
import { q, fmtDateTime } from "@/lib/admin/queries";
import { SEGMENTS } from "@/lib/admin/segments";
import { waDigits } from "@/lib/format";

export const metadata = { title: "Marketing" };
export const dynamic = "force-dynamic";

export default async function Marketing() {
  await requireAdmin("marketing");
  const consent = await q<{ total: number; email: number; whatsapp: number; unsub: number; reminders_off: number }>(`select count(*)::int total, count(*) filter (where marketing_email)::int email,
    count(*) filter (where marketing_whatsapp)::int whatsapp, count(*) filter (where unsubscribed_at is not null)::int unsub, count(*) filter (where not reminders)::int reminders_off from customers`);
  const seg = await Promise.all(Object.entries(SEGMENTS).map(async ([k, s]) => {
    const r = await q<{ n: number; e: number; w: number }>(`select count(*)::int n, count(*) filter (where c.marketing_email and c.unsubscribed_at is null)::int e, count(*) filter (where c.marketing_whatsapp and c.unsubscribed_at is null)::int w from customers c where ${s.where}`);
    return { key: k, label: s.label, ...(r.rows[0] ?? { n: 0, e: 0, w: 0 }) };
  }));
  const abandoned = await q<{ kind: string; id: string; name: string; email: string; phone: string | null; amount: string; created_at: Date; marketing_email: boolean | null; marketing_whatsapp: boolean | null }>(`
    select * from (
      select 'Store order' kind, o.id, o.name, o.email, o.phone, o.total amount, o.created_at, c.marketing_email, c.marketing_whatsapp from orders o left join customers c on c.email = lower(o.email) where o.payment_status = 'unpaid' and o.status = 'pending_payment' and o.created_at > now() - interval '7 days'
      union all select 'Consultation', b.id, b.name, b.email, b.phone, b.amount, b.created_at, c.marketing_email, c.marketing_whatsapp from consultation_bookings b left join customers c on c.email = lower(b.email) where b.payment_status = 'unpaid' and b.status = 'pending_payment' and b.created_at > now() - interval '7 days'
      union all select 'Report', r.id, r.name, r.email, r.phone, r.amount, r.created_at, c.marketing_email, c.marketing_whatsapp from report_orders r left join customers c on c.email = lower(r.email) where r.payment_status = 'unpaid' and r.status = 'pending_payment' and r.created_at > now() - interval '7 days'
      union all select 'Membership', m.id, m.name, m.email, m.phone, m.amount, m.created_at, c.marketing_email, c.marketing_whatsapp from memberships m left join customers c on c.email = lower(m.email) where m.payment_status = 'unpaid' and m.status = 'pending_payment' and m.created_at > now() - interval '7 days'
    ) x order by created_at desc limit 100`);
  const log = await q<{ kind: string; entity_id: string; email: string; sent: boolean; created_at: Date }>(`select * from notification_log order by created_at desc limit 50`);
  const k = consent.rows[0];
  return (
    <>
      <AdminHeader title="Marketing & retention" sub="Consent-based segments, abandoned checkouts and automated reminders. Promotional messages may only go to customers who opted in; every email carries an unsubscribe link (DPDP Act 2023, TRAI TCCCPR)." />
      <DbNotice error={consent.error} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Stat label="Customers" value={k?.total ?? 0} />
        <Stat label="Email opt-in" value={k?.email ?? 0} />
        <Stat label="WhatsApp opt-in" value={k?.whatsapp ?? 0} />
        <Stat label="Unsubscribed" value={k?.unsub ?? 0} />
        <Stat label="Reminders turned off" value={k?.reminders_off ?? 0} />
      </div>
      <h2 className="mb-3 mt-10 font-[family-name:var(--font-display)] text-2xl">Segments</h2>
      <Table head={["Segment", "Customers", "Email opt-in", "WhatsApp opt-in", "Export (opted-in only)"]}>
        {seg.map((s) => (
          <tr key={s.key}><Td>{s.label}</Td><Td>{s.n}</Td><Td>{s.e}</Td><Td>{s.w}</Td>
            <Td className="text-xs">{s.e > 0 && <a href={`/api/admin/segments?segment=${s.key}&channel=email`} className="mr-3 text-gold underline">Email CSV</a>}{s.w > 0 && <a href={`/api/admin/segments?segment=${s.key}&channel=whatsapp`} className="text-gold underline">WhatsApp CSV</a>}{!s.e && !s.w && <span className="text-lavender">—</span>}</Td></tr>
        ))}
      </Table>
      <h2 className="mb-3 mt-10 font-[family-name:var(--font-display)] text-2xl">Abandoned checkouts · last 7 days</h2>
      <p className="mb-3 text-xs text-lavender">Unpaid checkouts. The daily automation emails opted-in customers once (2–48 h later). WhatsApp follow-up links appear only for customers who opted in to WhatsApp.</p>
      <Table head={["Started", "Type", "Customer", "Amount", "Consent", "Follow up"]} empty={!abandoned.rows.length}>
        {abandoned.rows.map((a) => (
          <tr key={a.id}><Td className="text-xs">{fmtDateTime(a.created_at)}</Td><Td className="text-xs">{a.kind}<br /><span className="font-mono text-lavender">{a.id}</span></Td><Td>{a.name}<br /><span className="text-xs text-lavender">{a.email}</span></Td>
            <Td>₹{Number(a.amount).toLocaleString("en-IN")}</Td>
            <Td className="text-xs">{a.marketing_email ? <Badge v="email" /> : null} {a.marketing_whatsapp ? <Badge v="whatsapp" /> : null}{!a.marketing_email && !a.marketing_whatsapp ? <span className="text-lavender">none</span> : null}</Td>
            <Td className="text-xs">{a.marketing_whatsapp && a.phone ? <a href={`https://wa.me/${waDigits(a.phone)}?text=${encodeURIComponent(`Hari Om ${a.name.split(" ")[0]}, this is Astro Raj. We noticed your ${a.kind.toLowerCase()} (${a.id}) was not completed — can we help?`)}`} target="_blank" rel="noopener noreferrer" className="text-gold underline">WhatsApp</a> : <span className="text-lavender">no WhatsApp consent</span>}</Td></tr>
        ))}
      </Table>
      <h2 className="mb-3 mt-10 flex flex-wrap items-center gap-4 font-[family-name:var(--font-display)] text-2xl">Automated messages <RunAction body={{ action: "automation" }} label="Run daily automation now" done="Automation finished" /></h2>
      <p className="mb-3 text-xs text-lavender">Runs every morning (Vercel Cron, 09:00 IST): payment reconciliation, membership expiry, consultation reminders, renewal reminders, course nudges, abandoned-checkout and follow-up emails. Each message is sent at most once.</p>
      <Table head={["When", "Message", "Reference", "Customer", "Delivered"]} empty={!log.rows.length}>
        {log.rows.map((l, i) => <tr key={i}><Td className="text-xs">{fmtDateTime(l.created_at)}</Td><Td className="text-xs">{l.kind.replace(/_/g, " ")}</Td><Td className="font-mono text-xs">{l.entity_id}</Td><Td className="text-xs">{l.email}</Td><Td><Badge v={l.sent ? "sent" : "not sent (email off)"} /></Td></tr>)}
      </Table>
    </>
  );
}
