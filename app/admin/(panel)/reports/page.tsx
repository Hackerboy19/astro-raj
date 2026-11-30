import Link from "next/link";
import { requireAdmin } from "@/lib/admin/auth";
import { AdminHeader, Badge, DbNotice, Table, Td } from "@/components/admin/ui";
import { ReportUpload, ToggleAction } from "@/components/admin/AdminForms";
import { PromptAction, StatusSelect } from "@/components/admin/AdminControls";
import { q, fmtDateTime } from "@/lib/admin/queries";
import { formatMoney } from "@/lib/currency";

export const metadata = { title: "Kundli reports" };

export default async function Reports() {
  await requireAdmin("reports");
  const types = await q<{ code: string; name: string; delivery: string; active: boolean; turnaround: string }>(`select * from report_types order by sort`);
  const { rows, error } = await q(`select id, report_code, name, email, phone, country, birth, partner, questions, currency, amount, status, payment_status, pdf_name, delivered_at, created_at from report_orders order by created_at desc limit 200`);
  return (
    <>
      <AdminHeader title="Kundli reports" sub="Paid reports: an automated chart appendix is generated on payment; upload Rajat Thakur's written reading (PDF) and deliver — the customer receives a secure link by email and in their account." />
      <DbNotice error={error ?? types.error} />
      <h2 className="mb-3 font-[family-name:var(--font-display)] text-2xl">Report catalogue</h2>
      <Table head={["Report", "Delivery", "Published", "Price"]}>
        {types.rows.map((t) => (
          <tr key={t.code}><Td>{t.name}<br /><span className="font-mono text-[11px] text-lavender">{t.code}</span></Td><Td className="text-xs">{t.delivery === "instant" ? "Instant automated PDF" : "Prepared by Rajat Thakur"}</Td>
            <Td><Badge v={t.active ? "active" : "hidden"} /> {t.code !== "free-kundli" && <ToggleAction body={{ action: "reportType", code: t.code, active: !t.active }} label={t.active ? "Unpublish" : "Publish"} />}</Td>
            <Td className="text-xs">{t.code === "free-kundli" ? "Free" : <Link href="/admin/pricing#reports" className="text-gold">Set price →</Link>}</Td></tr>
        ))}
      </Table>
      <p className="mb-8 mt-2 text-xs text-lavender">A paid report is only offered on the website when it is published <em>and</em> has a price set in Pricing.</p>
      <h2 className="mb-3 font-[family-name:var(--font-display)] text-2xl">Orders</h2>
      <Table head={["Order", "Customer", "Report & birth details", "Amount", "PDF", "Status"]} empty={!rows.length}>
        {rows.map((r) => {
          const b = r.birth as { name: string; date: string; time?: string; unsure?: boolean; place: { label: string } };
          const p = r.partner as typeof b | null;
          return (
            <tr key={String(r.id)}>
              <Td><span className="font-mono text-xs text-gold">{String(r.id)}</span><br /><span className="text-[11px] text-lavender">{fmtDateTime(r.created_at)}</span></Td>
              <Td>{String(r.name)}<br /><span className="text-xs text-lavender">{String(r.email)}<br />{String(r.phone ?? "")} {String(r.country ?? "")}</span></Td>
              <Td className="max-w-[280px] text-xs">{types.rows.find((t) => t.code === r.report_code)?.name}<p className="mt-1 text-lavender">{b.name}: {b.date} {b.unsure ? "(time unsure)" : b.time} · {b.place.label}</p>{p && <p className="text-lavender">Partner {p.name}: {p.date} {p.unsure ? "(time unsure)" : p.time} · {p.place.label}</p>}{r.questions ? <details><summary className="cursor-pointer text-ivory">Questions</summary><p className="whitespace-pre-wrap text-lavender">{String(r.questions)}</p></details> : null}</Td>
              <Td className="whitespace-nowrap">{formatMoney(Number(r.amount), String(r.currency))}<br /><Badge v={String(r.payment_status)} /></Td>
              <Td className="text-xs">{r.pdf_name ? <a className="text-gold" href={`/api/admin/reports/pdf?id=${r.id}`} target="_blank">{String(r.pdf_name).startsWith("automated-") ? "Automated appendix" : "Final report"} ↗</a> : "—"}
                <div className="mt-1 space-y-1">{r.payment_status === "paid" && <><ReportUpload id={String(r.id)} /><PromptAction label="Regenerate appendix" body={{ action: "reportGenerate", id: r.id }} /></>}</div></Td>
              <Td><div className="flex flex-col items-start gap-1.5"><StatusSelect entity={"report" as never} id={String(r.id)} value={String(r.status)} options={["pending_payment", "paid", "in_preparation", "delivered", "cancelled", "refunded"]} />
                {r.payment_status === "paid" && r.status !== "delivered" && <PromptAction label="Deliver to customer" body={{ action: "reportDeliver", id: r.id }} confirm="Email the secure download link to the customer now?" />}
                {r.delivered_at ? <span className="text-[11px] text-success">Delivered {fmtDateTime(r.delivered_at)}</span> : null}</div></Td>
            </tr>
          );
        })}
      </Table>
    </>
  );
}
