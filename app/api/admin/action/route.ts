import { NextResponse } from "next/server";
import { z } from "zod";
import { currentRole } from "@/lib/admin/auth";
import { db } from "@/lib/server/db";
import { refundPayment, razorpayEnabled } from "@/lib/server/razorpay";
import { getProduct } from "@/lib/content";

const STATUS = {
  consultation: ["request", "pending_payment", "confirmed", "completed", "cancelled", "refunded"],
  service: ["request", "confirmed", "scheduled", "completed", "cancelled", "refunded"],
  order: ["pending_payment", "awaiting_shipping_quote", "paid", "processing", "shipped", "delivered", "cancelled", "refunded"],
} as const;
const TABLE = { consultation: "consultation_bookings", service: "service_bookings", order: "orders" } as const;

const Action = z.discriminatedUnion("action", [
  z.object({ action: z.literal("status"), entity: z.enum(["consultation", "service", "order"]), id: z.string().max(40), status: z.string().max(40), notes: z.string().max(2000).optional() }),
  z.object({ action: z.literal("markPaidManual"), entity: z.enum(["consultation", "service", "order"]), id: z.string().max(40), reference: z.string().min(3).max(80) }),
  z.object({ action: z.literal("tracking"), id: z.string().max(40), courier: z.string().max(60), tracking: z.string().max(80) }),
  z.object({ action: z.literal("serviceAmount"), id: z.string().max(40), amount: z.number().min(0).max(10_000_000) }),
  z.object({ action: z.literal("refund"), paymentId: z.string().max(60), amount: z.number().positive().optional() }),
  z.object({ action: z.literal("override"), slug: z.string().max(140), price: z.number().positive().nullable().optional(), inStock: z.boolean().nullable().optional() }),
  z.object({ action: z.literal("coupon"), code: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,30}$/), type: z.enum(["percent", "flat"]), value: z.number().positive(), appliesTo: z.enum(["all", "products", "courses"]), minAmount: z.number().min(0).default(0), maxUses: z.number().int().positive().nullable().optional(), expiresAt: z.string().nullable().optional() }),
  z.object({ action: z.literal("couponToggle"), code: z.string().max(30), active: z.boolean() }),
  z.object({ action: z.literal("enquiry"), id: z.number().int(), status: z.enum(["new", "in_progress", "resolved", "spam"]) }),
]);
const OWNER_ONLY = new Set(["refund", "override", "coupon", "couponToggle", "serviceAmount", "markPaidManual"]);

export async function POST(req: Request) {
  const role = await currentRole();
  if (!role) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  const parsed = Action.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid request" }, { status: 400 });
  const a = parsed.data;
  if (OWNER_ONLY.has(a.action) && role !== "owner") return NextResponse.json({ error: "Only the owner account can do this" }, { status: 403 });
  const sql = db();
  if (!sql) return NextResponse.json({ error: "Database not configured" }, { status: 503 });

  try {
    switch (a.action) {
      case "status": {
        if (!(STATUS[a.entity] as readonly string[]).includes(a.status)) return NextResponse.json({ error: "Invalid status" }, { status: 400 });
        await sql.unsafe(`update ${TABLE[a.entity]} set status = $1, admin_notes = coalesce($2, admin_notes), updated_at = now() where id = $3`, [a.status, a.notes ?? null, a.id]);
        break;
      }
      case "markPaidManual":
        await sql.unsafe(`update ${TABLE[a.entity]} set payment_status = 'paid', status = case when $1 = 'order' then 'paid' else 'confirmed' end,
          admin_notes = concat_ws(E'\\n', admin_notes, $2::text), updated_at = now() where id = $3`, [a.entity, `Manual payment: ${a.reference}`, a.id]);
        break;
      case "tracking":
        await sql`update orders set courier = ${a.courier}, tracking_number = ${a.tracking}, status = 'shipped', updated_at = now() where id = ${a.id}`;
        break;
      case "serviceAmount":
        await sql`update service_bookings set amount = ${a.amount}, updated_at = now() where id = ${a.id}`;
        break;
      case "refund": {
        if (!razorpayEnabled()) return NextResponse.json({ error: "Razorpay not configured" }, { status: 503 });
        const [p] = await sql<{ amount: string; refunded_amount: string; entity_type: keyof typeof TABLE; entity_id: string }[]>`select amount, refunded_amount, entity_type, entity_id from payments where razorpay_payment_id = ${a.paymentId}`;
        if (!p) return NextResponse.json({ error: "Payment not found" }, { status: 404 });
        const remaining = Number(p.amount) - Number(p.refunded_amount);
        if ((a.amount ?? remaining) > remaining + 0.001) return NextResponse.json({ error: `Maximum refundable is ₹${remaining}` }, { status: 400 });
        const r = await refundPayment(a.paymentId, a.amount);
        const refunded = r.amount / 100;
        await sql`update payments set refunded_amount = refunded_amount + ${refunded}, status = case when refunded_amount + ${refunded} >= amount then 'refunded' else 'partially_refunded' end, updated_at = now() where razorpay_payment_id = ${a.paymentId}`;
        if (refunded >= remaining) await sql.unsafe(`update ${TABLE[p.entity_type]} set status = 'refunded', payment_status = 'refunded', updated_at = now() where id = $1`, [p.entity_id]);
        break;
      }
      case "override": {
        if (!getProduct(a.slug)) return NextResponse.json({ error: "Unknown product" }, { status: 404 });
        await sql`insert into product_overrides (slug, price, in_stock) values (${a.slug}, ${a.price ?? null}, ${a.inStock ?? null})
                  on conflict (slug) do update set price = excluded.price, in_stock = excluded.in_stock, updated_at = now()`;
        break;
      }
      case "coupon":
        if (a.type === "percent" && a.value > 90) return NextResponse.json({ error: "Percentage coupons are capped at 90%" }, { status: 400 });
        await sql`insert into coupons (code, type, value, applies_to, min_amount, max_uses, expires_at) values (${a.code}, ${a.type}, ${a.value}, ${a.appliesTo}, ${a.minAmount}, ${a.maxUses ?? null}, ${a.expiresAt ?? null})`;
        break;
      case "couponToggle":
        await sql`update coupons set active = ${a.active} where code = ${a.code}`;
        break;
      case "enquiry":
        await sql`update enquiries set status = ${a.status} where id = ${a.id}`;
        break;
    }
    await sql`insert into admin_audit (actor, action, entity, entity_id, details) values (${role}, ${a.action}, ${"entity" in a ? a.entity : a.action}, ${"id" in a ? String(a.id) : "slug" in a ? a.slug : "code" in a ? a.code : "paymentId" in a ? a.paymentId : null}, ${sql.json(a as never)})`;
    return NextResponse.json({ ok: true });
  } catch (e) {
    const msg = (e as Error).message;
    return NextResponse.json({ error: /duplicate key/.test(msg) ? "That code already exists" : msg }, { status: 500 });
  }
}
