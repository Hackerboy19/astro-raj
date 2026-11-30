import { requireAdmin } from "@/lib/admin/auth";
import { AdminHeader, Badge, DbNotice, Filters, Table, Td } from "@/components/admin/ui";
import { PromptAction, StatusSelect } from "@/components/admin/AdminControls";
import { q, fmtDateTime } from "@/lib/admin/queries";
import { inr } from "@/lib/format";

export const metadata = { title: "Orders" };
const STATUSES = ["pending_payment", "awaiting_shipping_quote", "paid", "processing", "shipped", "delivered", "cancelled", "refunded"];

export default async function Orders({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  await requireAdmin("orders");
  const sp = await searchParams;
  const status = STATUSES.includes(sp.status ?? "") ? sp.status : undefined;
  const term = (sp.q ?? "").trim();
  const { rows, error } = await q(
    `select * from orders where ($1::text is null or status = $1) and ($2 = '' or id ilike '%'||$2||'%' or name ilike '%'||$2||'%' or email ilike '%'||$2||'%' or phone ilike '%'||$2||'%' or tracking_number ilike '%'||$2||'%')
     order by created_at desc limit 200`, [status ?? null, term]);
  return (
    <>
      <AdminHeader title="Orders" sub="Shop & course orders. Adding tracking marks an order as shipped." />
      <DbNotice error={error} />
      <Filters base="/admin/orders" options={STATUSES} current={status} q={term} />
      <Table head={["Order", "Customer", "Items", "Ship to", "Totals", "Fulfilment", "Status"]} empty={!rows.length}>
        {rows.map((r) => {
          const items = (r.items ?? []) as { kind: string; name: string; qty: number; unitPrice: number }[];
          const a = r.shipping_address as Record<string, string> | null;
          return (
            <tr key={String(r.id)}>
              <Td><span className="font-mono text-xs text-gold">{String(r.id)}</span><br /><span className="text-[11px] text-lavender">{fmtDateTime(r.created_at)}</span></Td>
              <Td>{String(r.name)}<br /><span className="text-xs text-lavender">{String(r.email)}<br />{String(r.phone)}</span></Td>
              <Td className="max-w-[260px] text-xs">{items.map((i, n) => <p key={n}>{i.name} × {i.qty} <span className="text-lavender">({inr(i.unitPrice)}{i.kind === "course" ? ", course" : ""})</span></p>)}{r.admin_notes ? <p className="mt-1 text-gold">Note: {String(r.admin_notes)}</p> : null}</Td>
              <Td className="max-w-[200px] text-xs text-lavender">{a ? `${a.line1}${a.line2 ? ", " + a.line2 : ""}, ${a.city}, ${a.state} ${a.postalCode}, ${a.country}` : "Digital only"}</Td>
              <Td className="whitespace-nowrap text-xs">Subtotal {inr(Number(r.subtotal))}<br />{Number(r.discount) > 0 && <>Discount −{inr(Number(r.discount))} {r.coupon_code ? `(${r.coupon_code})` : ""}<br /></>}Shipping {inr(Number(r.shipping))}<br /><strong className="text-sm text-gold-bright">{inr(Number(r.total))}</strong><br /><Badge v={String(r.payment_status)} /></Td>
              <Td className="text-xs">{r.tracking_number ? <>{String(r.courier)}<br /><span className="font-mono">{String(r.tracking_number)}</span></> : <span className="text-lavender">—</span>}<br /><PromptAction className="mt-1" label="Add tracking" body={{ action: "tracking", id: r.id }} fields={[{ key: "courier", label: "Courier name" }, { key: "tracking", label: "Tracking number" }]} /></Td>
              <Td><div className="flex flex-col items-start gap-1.5"><StatusSelect entity="order" id={String(r.id)} value={String(r.status)} options={STATUSES} />{r.payment_status !== "paid" && <PromptAction label="Mark paid" body={{ action: "markPaidManual", entity: "order", id: r.id }} fields={[{ key: "reference", label: "Payment reference" }]} />}</div></Td>
            </tr>
          );
        })}
      </Table>
    </>
  );
}
