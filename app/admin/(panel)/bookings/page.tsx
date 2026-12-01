import { waDigits } from "@/lib/format";
import { requireAdmin } from "@/lib/admin/auth";
import { AdminHeader, Badge, DbNotice, Filters, Table, Td } from "@/components/admin/ui";
import { PromptAction, StatusSelect } from "@/components/admin/AdminControls";
import { q, fmtDateTime } from "@/lib/admin/queries";
import { getService } from "@/lib/content";
import { inr } from "@/lib/format";

export const metadata = { title: "Consultations" };
const STATUSES = ["request", "pending_payment", "confirmed", "completed", "cancelled", "refunded"];

export default async function Bookings({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  await requireAdmin("bookings");
  const sp = await searchParams;
  const status = STATUSES.includes(sp.status ?? "") ? sp.status : undefined;
  const term = (sp.q ?? "").trim();
  const { rows, error } = await q(
    `select * from consultation_bookings where ($1::text is null or status = $1) and ($2 = '' or id ilike '%'||$2||'%' or name ilike '%'||$2||'%' or email ilike '%'||$2||'%' or phone ilike '%'||$2||'%')
     order by slot_date desc nulls last, created_at desc limit 200`, [status ?? null, term]);
  return (
    <>
      <AdminHeader title="Consultation bookings" sub="Birth details are confidential — visible to signed-in admins only." />
      <DbNotice error={error} />
      <Filters base="/admin/bookings" options={STATUSES} current={status} q={term} />
      <Table head={["Booking", "Client", "Service & format", "Slot (IST)", "Birth details", "Query", "Amount", "Status"]} empty={!rows.length}>
        {rows.map((r) => {
          const place = r.birth_place as { label?: string } | null;
          return (
            <tr key={String(r.id)}>
              <Td><span className="font-mono text-xs text-gold">{String(r.id)}</span><br /><span className="text-[11px] text-lavender">{fmtDateTime(r.created_at)}</span></Td>
              <Td>{String(r.name)}<br /><a className="text-xs text-lavender hover:text-gold" href={`mailto:${r.email}`}>{String(r.email)}</a><br /><a className="text-xs text-lavender hover:text-gold" href={`https://wa.me/${waDigits(r.phone)}`} target="_blank" rel="noreferrer">{String(r.phone)}</a></Td>
              <Td>{getService(String(r.service_slug))?.title ?? String(r.service_slug)}<br /><span className="text-xs text-lavender">{r.mode === "offline" ? "In-person" : `${r.call_type} · ${r.duration_minutes} min · ${r.urgency}`}</span></Td>
              <Td className="whitespace-nowrap">{String(r.slot_date ?? "").slice(0, 10)}<br />{String(r.slot_time ?? "")}{r.user_timezone && r.user_timezone !== "Asia/Kolkata" ? <><br /><span className="text-[11px] text-lavender">client tz {String(r.user_timezone)}</span></> : null}</Td>
              <Td className="text-xs">{String(r.birth_date ?? "").slice(0, 10)} · {r.birth_time_unsure ? "time unsure" : String(r.birth_time ?? "")}<br /><span className="text-lavender">{place?.label}</span></Td>
              <Td className="max-w-[260px] text-xs text-lavender"><details><summary className="cursor-pointer text-ivory">View</summary><p className="mt-1 whitespace-pre-wrap">{String(r.query ?? "")}</p>{r.admin_notes ? <p className="mt-2 text-gold">Notes: {String(r.admin_notes)}</p> : null}</details></Td>
              <Td className="whitespace-nowrap">{inr(Number(r.amount))}<br /><Badge v={String(r.payment_status)} /></Td>
              <Td>
                <div className="flex flex-col items-start gap-1.5">
                  <StatusSelect entity="consultation" id={String(r.id)} value={String(r.status)} options={STATUSES} />
                  {r.payment_status !== "paid" && <PromptAction label="Mark paid" body={{ action: "markPaidManual", entity: "consultation", id: r.id }} fields={[{ key: "reference", label: "Payment reference (UPI txn / receipt no.)" }]} />}
                  {Boolean(r.slot_date) && !["cancelled", "refunded", "completed"].includes(String(r.status)) && <PromptAction label="Reschedule" body={{ action: "reschedule", id: r.id }} fields={[{ key: "slotDate", label: "New date (YYYY-MM-DD)" }, { key: "slotTime", label: "New time in IST (HH:MM, half-hourly 09:00–19:30)" }]} />}
                  <PromptAction label="Add note" body={{ action: "status", entity: "consultation", id: r.id, status: r.status }} fields={[{ key: "notes", label: "Admin note" }]} />
                </div>
              </Td>
            </tr>
          );
        })}
      </Table>
    </>
  );
}
