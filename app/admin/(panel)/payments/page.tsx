import { requireAdmin } from "@/lib/admin/auth";
import { AdminHeader, Badge, DbNotice, Table, Td } from "@/components/admin/ui";
import { PromptAction } from "@/components/admin/AdminControls";
import { q, fmtDateTime } from "@/lib/admin/queries";
import { inr } from "@/lib/format";
import { RunAction } from "@/components/admin/AdminForms";
import { formatMoney } from "@/lib/currency";

export const metadata = { title: "Payments & Refunds" };

export default async function Payments() {
  await requireAdmin("payments");
  const { rows, error } = await q(`select * from payments order by created_at desc limit 300`);
  const events = await q<{ created_at: Date; event: string; source: string; razorpay_order_id: string | null; razorpay_payment_id: string | null; subscription_id: string | null; amount: string | null }>(`select * from payment_events order by id desc limit 100`);
  const invoices = await q<{ number: string; entity: string; entity_id: string; issued_at: Date; currency: string; amount: string; tax: unknown }>(`select * from invoices order by issued_at desc limit 100`);
  const stale = await q<{ n: number }>(`select count(*)::int n from payments where status = 'created' and created_at < now() - interval '10 minutes' and created_at > now() - interval '7 days'`);
  return (
    <>
      <AdminHeader title="Payments & refunds" sub="Razorpay payments. Refunds are issued through Razorpay and reconciled via webhook (owner only)." />
      <DbNotice error={error} />
      <div className="card-cosmic mb-6 flex flex-wrap items-center justify-between gap-3 p-5 text-sm">
        <span>{stale.rows[0]?.n ?? 0} checkout{stale.rows[0]?.n === 1 ? "" : "s"} still awaiting confirmation after 10 minutes. Reconciliation asks Razorpay directly and only marks an order paid when Razorpay reports a captured payment (it also runs daily).</span>
        <RunAction body={{ action: "reconcile" }} label="Reconcile with Razorpay" done="Reconciliation complete" />
      </div>
      <Table head={["Created", "For", "Razorpay order / payment", "Amount", "Refunded", "Status", ""]} empty={!rows.length}>
        {rows.map((r) => {
          const remaining = Number(r.amount) - Number(r.refunded_amount);
          return (
            <tr key={String(r.id)}>
              <Td className="whitespace-nowrap text-xs">{fmtDateTime(r.created_at)}</Td>
              <Td className="text-xs">{String(r.entity_type)}<br /><span className="font-mono text-gold">{String(r.entity_id)}</span></Td>
              <Td className="font-mono text-xs">{String(r.razorpay_order_id)}<br />{String(r.razorpay_payment_id ?? "—")}</Td>
              <Td>{inr(Number(r.amount))}</Td>
              <Td>{Number(r.refunded_amount) ? inr(Number(r.refunded_amount)) : "—"}</Td>
              <Td><Badge v={String(r.status)} /></Td>
              <Td>{r.razorpay_payment_id && remaining > 0 && (r.status === "captured" || r.status === "partially_refunded") ? (
                <PromptAction label="Refund" body={{ action: "refund", paymentId: r.razorpay_payment_id }} fields={[{ key: "amount", label: `Refund amount in ₹ (blank = full ₹${remaining})`, type: "number" }]} confirm="Issue this refund through Razorpay? This cannot be undone." />
              ) : null}</Td>
            </tr>
          );
        })}
      </Table>
      <h2 className="mb-3 mt-10 font-[family-name:var(--font-display)] text-2xl">Invoices & receipts</h2>
      <Table head={["Number", "Issued", "For", "Amount", "Type", ""]} empty={!invoices.rows.length}>
        {invoices.rows.map((v) => <tr key={v.number}><Td className="font-mono text-xs">{v.number}</Td><Td className="text-xs">{fmtDateTime(v.issued_at)}</Td><Td className="text-xs">{v.entity} · <span className="font-mono">{v.entity_id}</span></Td><Td>{formatMoney(Number(v.amount), v.currency)}</Td><Td><Badge v={v.tax ? "tax invoice" : "receipt"} /></Td>
          <Td><a href={`/api/invoices?entity=${v.entity}&id=${v.entity_id}`} target="_blank" className="text-xs text-gold underline">PDF</a></Td></tr>)}
      </Table>
      <h2 className="mb-3 mt-10 font-[family-name:var(--font-display)] text-2xl">Transaction log</h2>
      <p className="mb-3 text-xs text-lavender">Append-only record of every order creation, checkout verification, webhook, reconciliation, manual payment and refund.</p>
      <Table head={["When", "Event", "Source", "Order / payment / subscription", "Amount"]} empty={!events.rows.length}>
        {events.rows.map((e, i) => <tr key={i}><Td className="text-xs">{fmtDateTime(e.created_at)}</Td><Td className="text-xs">{e.event}</Td><Td><Badge v={e.source} /></Td>
          <Td className="font-mono text-[11px]">{[e.razorpay_order_id, e.razorpay_payment_id, e.subscription_id].filter(Boolean).join(" · ") || "—"}</Td><Td className="text-xs">{e.amount != null ? inr(Number(e.amount)) : "—"}</Td></tr>)}
      </Table>
    </>
  );
}
