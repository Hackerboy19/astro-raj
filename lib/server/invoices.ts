import "server-only";
import { db } from "./db";
import { getContent } from "./content-store";
import { newDoc, header, footer, safe, C } from "./pdf";
import { formatMoney } from "@/lib/currency";
import type { Entity } from "./payments";

const TABLE: Record<Entity, string> = { consultation: "consultation_bookings", service: "service_bookings", order: "orders", report: "report_orders", membership: "memberships" };

/** Indian financial year label for a date, e.g. 2026-27. */
const fy = (d: Date) => { const y = d.getUTCMonth() >= 3 ? d.getUTCFullYear() : d.getUTCFullYear() - 1; return `${y}-${String((y + 1) % 100).padStart(2, "0")}`; };

/** Issues the invoice/receipt number once per paid entity (idempotent). Tax settings are snapshotted at issue time. */
export async function ensureInvoice(entity: Entity, id: string) {
  const sql = db();
  if (!sql) return null;
  const [existing] = await sql<{ number: string }[]>`select number from invoices where entity = ${entity} and entity_id = ${id}`;
  if (existing) return existing.number;
  const rows = await sql.unsafe(`select * from ${TABLE[entity]} where id = $1 and payment_status = 'paid'`, [id]);
  const row = rows[0] as Record<string, unknown> | undefined;
  if (!row) return null;
  const tax = await getContent("invoice");
  const applyTax = tax.gstEnabled && /^[0-9A-Z]{15}$/.test(tax.gstin) && String(row.currency ?? "INR") === "INR";
  const [{ n }] = await sql<{ n: string }[]>`select nextval('invoice_seq')::text as n`;
  const number = `AR/${fy(new Date())}/${n.padStart(6, "0")}`;
  await sql`insert into invoices (number, entity, entity_id, currency, amount, tax)
            values (${number}, ${entity}, ${id}, ${String(row.currency ?? "INR")}, ${Number(row.amount ?? row.total ?? 0)}, ${applyTax ? sql.json({ gstin: tax.gstin, rate: tax.gstRatePercent, inclusive: tax.pricesIncludeTax, placeOfSupply: tax.placeOfSupply }) : null})
            on conflict (entity, entity_id) do nothing`;
  const [inv] = await sql<{ number: string }[]>`select number from invoices where entity = ${entity} and entity_id = ${id}`;
  return inv?.number ?? null;
}

const LABEL: Record<Entity, string> = { consultation: "Astrology consultation", service: "Spiritual service", order: "Store order", report: "Astrology report", membership: "Membership" };

export async function invoicePdf(entity: Entity, id: string) {
  const sql = db();
  if (!sql) return null;
  const number = await ensureInvoice(entity, id);
  if (!number) return null;
  const [inv] = await sql<{ number: string; issued_at: Date; currency: string; amount: string; tax: { gstin: string; rate: number; inclusive: boolean; placeOfSupply: string } | null }[]>`select * from invoices where number = ${number}`;
  const row = (await sql.unsafe(`select * from ${TABLE[entity]} where id = $1`, [id]))[0] as Record<string, unknown>;
  const seller = await getContent("invoice");
  const { doc, fonts: f } = await newDoc();
  const page = doc.addPage([595, 842]);
  const isTax = Boolean(inv.tax);
  header(page, f, isTax ? "Tax Invoice" : "Payment Receipt", `${inv.number} · ${new Date(inv.issued_at).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}`);
  let y = 700;
  const text = (s: string, x: number, size = 10, font = f.sans, color = C.ink) => page.drawText(safe(s, font), { x, y, size, font, color });
  text(seller.legalName, 50, 11, f.serif); y -= 14;
  for (const line of seller.address.match(/.{1,70}(\s|$)/g) ?? []) { text(line.trim(), 50, 9, f.sans, C.muted); y -= 12; }
  if (isTax) { text(`GSTIN: ${inv.tax!.gstin}`, 50, 9); y -= 12; }
  y -= 10; text("Billed to", 50, 9, f.sans, C.muted); y -= 13;
  text(String(row.name ?? ""), 50, 11); y -= 13; text(String(row.email ?? ""), 50, 9, f.sans, C.muted); y -= 24;
  const money = (n: number) => formatMoney(n, inv.currency);
  const total = Number(inv.amount);
  const lines: [string, number][] = entity === "order"
    ? ((row.items as { name: string; qty: number; unitPrice: number }[]) ?? []).map((i) => [`${i.name} × ${i.qty}`, i.unitPrice * i.qty] as [string, number])
    : [[`${LABEL[entity]} — ${String(row.service_slug ?? row.report_code ?? row.plan_code ?? id)}`, total]];
  if (entity === "order") {
    if (Number(row.discount) > 0) lines.push([`Discount${row.coupon_code ? ` (${row.coupon_code})` : ""}`, -Number(row.discount)]);
    if (Number(row.shipping) > 0) lines.push(["Shipping", Number(row.shipping)]);
  }
  page.drawRectangle({ x: 50, y: y - 4, width: 495, height: 20, color: C.navy });
  text("Description", 58, 9); text("Amount", 470, 9); y -= 22;
  for (const [d, a] of lines) { text(d.slice(0, 80), 58, 10); text(money(a), 470, 10); y -= 16; }
  y -= 6; page.drawLine({ start: { x: 50, y: y + 8 }, end: { x: 545, y: y + 8 }, thickness: 0.6, color: C.line });
  if (isTax) {
    const t = inv.tax!;
    const taxable = t.inclusive ? total / (1 + t.rate / 100) : total;
    const gst = t.inclusive ? total - taxable : total * (t.rate / 100);
    const intra = /uttarakhand/i.test(String((row.shipping_address as { state?: string } | null)?.state ?? row.country ?? t.placeOfSupply));
    text("Taxable value", 330, 10); text(money(taxable), 470, 10); y -= 15;
    if (intra) { text(`CGST ${t.rate / 2}%`, 330, 10); text(money(gst / 2), 470, 10); y -= 15; text(`SGST ${t.rate / 2}%`, 330, 10); text(money(gst / 2), 470, 10); y -= 15; }
    else { text(`IGST ${t.rate}%`, 330, 10); text(money(gst), 470, 10); y -= 15; }
    text("Total", 330, 12, f.serif); text(money(t.inclusive ? total : total + gst), 470, 12, f.serif); y -= 20;
  } else {
    text("Total paid", 330, 12, f.serif); text(money(total), 470, 12, f.serif); y -= 20;
  }
  text(`Reference ${id}${row.razorpay_payment_id ? ` · Razorpay ${row.razorpay_payment_id}` : ""}`, 50, 9, f.sans, C.muted);
  if (!isTax) { y -= 14; text("This is a payment receipt. No GST has been charged.", 50, 9, f.sans, C.muted); }
  footer(page, f, "Computer-generated document — no signature required.");
  return { bytes: await doc.save(), number: inv.number };
}
