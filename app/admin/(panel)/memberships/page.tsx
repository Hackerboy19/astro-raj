import Link from "next/link";
import { requireAdmin } from "@/lib/admin/auth";
import { AdminHeader, Badge, DbNotice, Table, Td } from "@/components/admin/ui";
import { PlanForm, ToggleAction } from "@/components/admin/AdminForms";
import { PromptAction, StatusSelect } from "@/components/admin/AdminControls";
import { q, fmtDate } from "@/lib/admin/queries";
import { formatMoney } from "@/lib/currency";

export const metadata = { title: "Memberships" };

export default async function Memberships() {
  await requireAdmin("memberships");
  const plans = await q<{ code: string; name: string; summary: string; benefits: string[]; duration_days: number; active: boolean; sort: number; billing: string; billing_interval: string | null; razorpay_plan_id: string | null }>(`select * from membership_plans order by sort, name`);
  const { rows, error } = await q(`select * from memberships order by created_at desc limit 300`);
  return (
    <>
      <AdminHeader title="Memberships" sub="Create plans, set their prices in Pricing, then publish. The /membership page appears on the website only when at least one plan is published and priced." />
      <DbNotice error={error ?? plans.error} />
      <div className="card-cosmic mb-6 p-5"><p className="mb-3 text-sm font-semibold">New plan</p><PlanForm /></div>
      <div className="space-y-3">
        {plans.rows.map((p) => (
          <details key={p.code} className="card-cosmic p-5"><summary className="cursor-pointer text-sm"><strong>{p.name}</strong> <span className="font-mono text-xs text-lavender">{p.code}</span> · {p.billing === "recurring" ? `auto-renew ${p.billing_interval}${p.razorpay_plan_id ? "" : " (no Razorpay plan yet → prepaid)"}` : `${p.duration_days} days prepaid`} · <Badge v={p.active ? "active" : "draft"} /> · <Link href="/admin/pricing#memberships" className="text-xs text-gold">price →</Link></summary><div className="mt-4"><PlanForm plan={p} /></div></details>
        ))}
      </div>
      <h2 className="mb-3 mt-10 font-[family-name:var(--font-display)] text-2xl">Members</h2>
      <Table head={["Member", "Plan", "Amount", "Valid", "Billing", "Status"]} empty={!rows.length}>
        {rows.map((m) => (
          <tr key={String(m.id)}>
            <Td>{String(m.name)}<br /><span className="text-xs text-lavender">{String(m.email)} · {String(m.phone ?? "")}</span></Td>
            <Td>{plans.rows.find((p) => p.code === m.plan_code)?.name ?? String(m.plan_code)}</Td>
            <Td>{formatMoney(Number(m.amount), String(m.currency))}<br /><Badge v={String(m.payment_status)} /></Td>
            <Td className="text-xs">{fmtDate(m.starts_at)} → {fmtDate(m.expires_at)}</Td>
            <Td className="text-xs">{m.razorpay_subscription_id ? <>Subscription <span className="font-mono">{String(m.razorpay_subscription_id)}</span><br />{Number(m.renewals)} renewal{Number(m.renewals) === 1 ? "" : "s"}</> : "Prepaid"}{m.cancel_at_period_end ? <><br /><Badge v="cancels at period end" /></> : m.payment_status === "paid" && ["active", "past_due"].includes(String(m.status)) ? <><br /><ToggleAction body={{ action: "membershipCancel", id: String(m.id) }} label="Stop renewal" confirmText="Stop future renewals? Access continues to the end of the paid period." /></> : null}</Td>
            <Td><div className="flex flex-col gap-1"><StatusSelect entity={"membership" as never} id={String(m.id)} value={String(m.status)} options={["pending_payment", "active", "past_due", "expired", "cancelled", "refunded"]} />{m.payment_status !== "paid" && <PromptAction label="Mark paid" body={{ action: "markPaidManual", entity: "membership", id: m.id }} fields={[{ key: "reference", label: "Payment reference" }]} />}</div></Td>
          </tr>
        ))}
      </Table>
    </>
  );
}
