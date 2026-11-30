import { requireAdmin } from "@/lib/admin/auth";
import { AdminHeader, Badge, DbNotice, Table, Td } from "@/components/admin/ui";
import { PromptAction } from "@/components/admin/AdminControls";
import { q, fmtDateTime } from "@/lib/admin/queries";
import { inr } from "@/lib/format";

export const metadata = { title: "Payments & Refunds" };

export default async function Payments() {
  await requireAdmin("payments");
  const { rows, error } = await q(`select * from payments order by created_at desc limit 300`);
  return (
    <>
      <AdminHeader title="Payments & refunds" sub="Razorpay payments. Refunds are issued through Razorpay and reconciled via webhook (owner only)." />
      <DbNotice error={error} />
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
    </>
  );
}
