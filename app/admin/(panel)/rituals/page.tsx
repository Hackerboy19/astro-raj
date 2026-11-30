import { requireAdmin } from "@/lib/admin/auth";
import { AdminHeader, Badge, DbNotice, Filters, Table, Td } from "@/components/admin/ui";
import { PromptAction, StatusSelect } from "@/components/admin/AdminControls";
import { q, fmtDateTime } from "@/lib/admin/queries";
import { getService } from "@/lib/content";
import { inr } from "@/lib/format";

export const metadata = { title: "Pooja · Vastu · Diksha" };
const STATUSES = ["request", "confirmed", "scheduled", "completed", "cancelled", "refunded"];

export default async function Rituals({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  await requireAdmin("rituals");
  const sp = await searchParams;
  const status = STATUSES.includes(sp.status ?? "") ? sp.status : undefined;
  const term = (sp.q ?? "").trim();
  const { rows, error } = await q(
    `select * from service_bookings where ($1::text is null or status = $1) and ($2 = '' or id ilike '%'||$2||'%' or name ilike '%'||$2||'%' or email ilike '%'||$2||'%' or phone ilike '%'||$2||'%')
     order by created_at desc limit 200`, [status ?? null, term]);
  return (
    <>
      <AdminHeader title="Pooja, Vastu & Diksha bookings" sub="Confirm muhurat and final dakshina, then mark as paid once payment is received." />
      <DbNotice error={error} />
      <Filters base="/admin/rituals" options={STATUSES} current={status} q={term} />
      <Table head={["Reference", "Devotee / client", "Service", "Mode & date", "Sankalp / site details", "Amount", "Status"]} empty={!rows.length}>
        {rows.map((r) => {
          const d = (r.details ?? {}) as Record<string, string | undefined>;
          return (
            <tr key={String(r.id)}>
              <Td><span className="font-mono text-xs text-gold">{String(r.id)}</span><br /><span className="text-[11px] text-lavender">{fmtDateTime(r.created_at)}</span></Td>
              <Td>{String(r.name)}<br /><span className="text-xs text-lavender">{String(r.email)}<br />{String(r.phone)} · {String(r.country ?? "")}</span></Td>
              <Td>{getService(String(r.service_slug))?.title ?? String(r.service_slug)}</Td>
              <Td className="whitespace-nowrap">{r.mode === "online" ? "Online" : "In-person"}<br /><span className="text-xs text-lavender">{String(r.preferred_date ?? "muhurat TBD").slice(0, 10)}</span></Td>
              <Td className="max-w-[280px] text-xs text-lavender">
                {d.gotra && <p>Gotra: <span className="text-ivory">{d.gotra}</span></p>}
                {d.sankalpNames && <p>Sankalp: <span className="text-ivory">{d.sankalpNames}</span></p>}
                {d.intention && <p>Intention: {d.intention}</p>}
                {d.propertyType && <p>Property: <span className="text-ivory">{d.propertyType}, {d.propertyCity} {d.propertySize}</span></p>}
                {d.notes && <p>Notes: {d.notes}</p>}
              </Td>
              <Td className="whitespace-nowrap">{inr(Number(r.amount))}<br /><Badge v={String(r.payment_status)} /><br /><PromptAction label="Set amount" body={{ action: "serviceAmount", id: r.id }} fields={[{ key: "amount", label: "Final dakshina (₹)", type: "number" }]} className="mt-1" /></Td>
              <Td><div className="flex flex-col items-start gap-1.5"><StatusSelect entity="service" id={String(r.id)} value={String(r.status)} options={STATUSES} />{r.payment_status !== "paid" && <PromptAction label="Mark paid" body={{ action: "markPaidManual", entity: "service", id: r.id }} fields={[{ key: "reference", label: "Payment reference" }]} />}</div></Td>
            </tr>
          );
        })}
      </Table>
    </>
  );
}
