import { requireAdmin } from "@/lib/admin/auth";
import { AdminHeader, Badge, DbNotice, Table, Td } from "@/components/admin/ui";
import { CouponForm, PromptAction } from "@/components/admin/AdminControls";
import { q, fmtDate } from "@/lib/admin/queries";
import { inr } from "@/lib/format";

export const metadata = { title: "Coupons" };

export default async function Coupons() {
  await requireAdmin("coupons");
  const { rows, error } = await q(`select * from coupons order by created_at desc`);
  return (
    <>
      <AdminHeader title="Coupons" sub="Validated server-side at checkout. Usage is counted when payment is captured." />
      <DbNotice error={error} />
      <div className="card-cosmic mb-8 p-5"><CouponForm /></div>
      <Table head={["Code", "Discount", "Applies to", "Minimum", "Usage", "Expires", "Referrer", "Status", ""]} empty={!rows.length}>
        {rows.map((r) => (
          <tr key={String(r.code)}>
            <Td className="font-mono text-gold">{String(r.code)}</Td>
            <Td>{r.type === "percent" ? `${Number(r.value)}%` : inr(Number(r.value))}</Td>
            <Td>{String(r.applies_to)}</Td>
            <Td>{Number(r.min_amount) ? inr(Number(r.min_amount)) : "—"}</Td>
            <Td>{String(r.used_count)}{r.max_uses ? ` / ${r.max_uses}` : ""}</Td>
            <Td className="text-xs">{fmtDate(r.expires_at)}</Td>
            <Td className="text-xs">{r.referrer_email ? String(r.referrer_email) : "—"}</Td>
            <Td><Badge v={r.active ? "active" : "disabled"} /></Td>
            <Td><PromptAction label={r.active ? "Disable" : "Enable"} body={{ action: "couponToggle", code: r.code, active: !r.active }} /></Td>
          </tr>
        ))}
      </Table>
    </>
  );
}
