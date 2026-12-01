import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { currentAdmin, hashPassword, MODULES, type Module } from "@/lib/admin/auth";
import { db } from "@/lib/server/db";
import { cancelSubscription, refundPayment, razorpayEnabled } from "@/lib/server/razorpay";
import { getCourse, getProduct, getService, testimonials } from "@/lib/content";
import { invalidatePrices, supportedCurrencies } from "@/lib/server/prices";
import { CMS_KEYS } from "@/lib/cms";
import { deliverReport, generateAutomatedReport } from "@/lib/server/reports";
import { issueCertificate } from "@/lib/server/academy";
import { SLOT_TIMES, istSlotToDate } from "@/lib/scheduling";
import { notify } from "@/lib/server/notify";
import { logPaymentEvent } from "@/lib/server/payments";
import { reconcilePayments } from "@/lib/server/reconcile";
import { runDaily } from "@/lib/server/automation";
import { ensureInvoice } from "@/lib/server/invoices";
import crypto from "node:crypto";
import type { Sql } from "postgres";

/** Customer-facing notice for status changes the customer needs to know about (best effort, never blocks the action). */
async function statusNotice(sql: Sql, entity: string, id: string, status: string) {
  const notices: Record<string, Record<string, string>> = {
    service: { scheduled: "Your ritual has been scheduled", completed: "Your ritual has been completed", cancelled: "Your booking has been cancelled" },
    consultation: { cancelled: "Your consultation has been cancelled", completed: "Thank you for your consultation" },
    order: { delivered: "Your order has been delivered", cancelled: "Your order has been cancelled" },
  };
  const title = notices[entity]?.[status];
  if (!title) return;
  const [r] = await sql.unsafe(`select name, email from ${TABLE[entity as keyof typeof TABLE]} where id = $1`, [id]) as unknown as { name: string; email: string }[];
  if (r) await notify(entity === "order" ? "order" : entity === "consultation" ? "booking" : "service", { id, email: r.email, name: r.name, title, rows: [["Reference", id], ["Status", status]] });
}

const ENT = z.enum(["consultation", "service", "order", "report", "membership"]);
const STATUS: Record<z.infer<typeof ENT>, string[]> = {
  consultation: ["request", "pending_payment", "confirmed", "completed", "cancelled", "refunded"],
  service: ["request", "confirmed", "scheduled", "completed", "cancelled", "refunded"],
  order: ["pending_payment", "awaiting_shipping_quote", "paid", "processing", "shipped", "delivered", "cancelled", "refunded"],
  report: ["pending_payment", "paid", "in_preparation", "delivered", "cancelled", "refunded"],
  membership: ["pending_payment", "active", "past_due", "expired", "cancelled", "refunded"],
};
const TABLE = { consultation: "consultation_bookings", service: "service_bookings", order: "orders", report: "report_orders", membership: "memberships" } as const;
const ENT_MODULE: Record<z.infer<typeof ENT>, Module> = { consultation: "bookings", service: "rituals", order: "orders", report: "reports", membership: "memberships" };
const priceKey = z.string().regex(/^(consult|service|course|product|report|membership):[a-z0-9-]+$/);

const Action = z.discriminatedUnion("action", [
  z.object({ action: z.literal("status"), entity: ENT, id: z.string().max(40), status: z.string().max(40), notes: z.string().max(2000).optional() }),
  z.object({ action: z.literal("markPaidManual"), entity: ENT, id: z.string().max(40), reference: z.string().min(3).max(80) }),
  z.object({ action: z.literal("tracking"), id: z.string().max(40), courier: z.string().max(60), tracking: z.string().max(80) }),
  z.object({ action: z.literal("serviceAmount"), id: z.string().max(40), amount: z.number().min(0).max(10_000_000) }),
  z.object({ action: z.literal("refund"), paymentId: z.string().max(60), amount: z.number().positive().optional() }),
  z.object({ action: z.literal("override"), slug: z.string().max(140), price: z.number().positive().nullable().optional(), inStock: z.boolean().nullable().optional(), stockQty: z.number().int().min(0).max(100000).nullable().optional() }),
  z.object({ action: z.literal("coupon"), code: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,30}$/), type: z.enum(["percent", "flat"]), value: z.number().positive(), appliesTo: z.enum(["all", "products", "courses"]), minAmount: z.number().min(0).default(0), maxUses: z.number().int().positive().nullable().optional(), expiresAt: z.string().nullable().optional(), referrerEmail: z.string().email().nullable().optional(), referrerName: z.string().max(80).nullable().optional() }),
  z.object({ action: z.literal("couponToggle"), code: z.string().max(30), active: z.boolean() }),
  z.object({ action: z.literal("enquiry"), id: z.number().int(), status: z.enum(["new", "in_progress", "resolved", "spam"]) }),
  z.object({ action: z.literal("price"), key: priceKey, currency: z.string().length(3), amount: z.number().min(0).nullable(), compareAt: z.number().min(0).nullable().optional(), active: z.boolean().default(true) }),
  z.object({ action: z.literal("cms"), key: z.string().max(60), value: z.unknown() }),
  z.object({ action: z.literal("reportType"), code: z.string().max(40), active: z.boolean(), turnaround: z.string().max(80).optional() }),
  z.object({ action: z.literal("reportGenerate"), id: z.string().max(40) }),
  z.object({ action: z.literal("reportDeliver"), id: z.string().max(40) }),
  z.object({ action: z.literal("plan"), code: z.string().regex(/^[a-z0-9-]{2,40}$/), name: z.string().min(2).max(80), summary: z.string().max(300).default(""), benefits: z.array(z.string().max(160)).max(20), durationDays: z.number().int().min(1).max(3660), active: z.boolean(), sort: z.number().int().default(0), billing: z.enum(["one_time", "recurring"]).default("one_time"), billingInterval: z.enum(["monthly", "yearly"]).nullable().optional(), razorpayPlanId: z.string().regex(/^plan_[A-Za-z0-9]+$/).nullable().optional().or(z.literal("")) }),
  z.object({ action: z.literal("membershipCancel"), id: z.string().max(40) }),
  z.object({ action: z.literal("lesson"), id: z.number().int().optional(), courseSlug: z.string().max(140), moduleTitle: z.string().min(1).max(160), title: z.string().min(1).max(200), videoUrl: z.string().url().max(500).nullable().optional(), duration: z.string().max(40).nullable().optional(), sort: z.number().int().default(0), freePreview: z.boolean().default(false) }),
  z.object({ action: z.literal("lessonDelete"), id: z.number().int() }),
  z.object({ action: z.literal("certificate"), email: z.string().email(), name: z.string().min(2).max(120), courseSlug: z.string().max(140) }),
  z.object({ action: z.literal("certificateRevoke"), id: z.string().max(40), revoked: z.boolean() }),
  z.object({ action: z.literal("reschedule"), id: z.string().max(40), slotDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), slotTime: z.string().regex(/^\d{2}:\d{2}$/) }),
  z.object({ action: z.literal("reconcile") }),
  z.object({ action: z.literal("quiz"), id: z.number().int().optional(), courseSlug: z.string().max(140), title: z.string().min(2).max(160), passPercent: z.number().int().min(1).max(100), sort: z.number().int().default(0),
    questions: z.array(z.object({ q: z.string().min(3).max(500), options: z.array(z.string().min(1).max(200)).min(2).max(8), answer: z.number().int().min(0) })).min(1).max(50)
      .refine((qs) => qs.every((x) => x.answer < x.options.length), "Each question needs one correct option") }),
  z.object({ action: z.literal("quizDelete"), id: z.number().int() }),
  z.object({ action: z.literal("assignment"), id: z.number().int().optional(), courseSlug: z.string().max(140), title: z.string().min(2).max(160), brief: z.string().min(10).max(4000), sort: z.number().int().default(0) }),
  z.object({ action: z.literal("assignmentDelete"), id: z.number().int() }),
  z.object({ action: z.literal("submissionReview"), id: z.number().int(), status: z.enum(["approved", "needs_changes"]), feedback: z.string().max(1000).optional().default("") }),
  z.object({ action: z.literal("automation") }),
  z.object({ action: z.literal("testimonial"), id: z.number().int().optional(), name: z.string().min(2).max(80), location: z.string().max(80).default(""), service: z.string().max(80).default(""), quote: z.string().min(10).max(1200), dateLabel: z.string().max(40).default(""), published: z.boolean(), sort: z.number().int().default(0) }),
  z.object({ action: z.literal("testimonialDelete"), id: z.number().int() }),
  z.object({ action: z.literal("testimonialImport") }),
  z.object({ action: z.literal("staff"), id: z.number().int().optional(), email: z.string().email(), name: z.string().min(2).max(80), role: z.enum(["owner", "manager", "staff"]), permissions: z.array(z.string()).max(30), active: z.boolean(), password: z.string().min(10).max(200).optional() }),
]);

const MODULE_FOR: Record<string, Module | ((a: Record<string, unknown>) => Module)> = {
  status: (a) => ENT_MODULE[a.entity as keyof typeof ENT_MODULE], markPaidManual: "payments", tracking: "orders", serviceAmount: "rituals", refund: "refunds",
  override: "inventory", coupon: "coupons", couponToggle: "coupons", enquiry: "enquiries", price: "pricing", cms: "cms", reportType: "pricing",
  reportGenerate: "reports", reportDeliver: "reports", plan: "memberships", membershipCancel: "memberships", lesson: "academy", lessonDelete: "academy", certificate: "academy",
  certificateRevoke: "academy", staff: "staff", testimonial: "cms", testimonialDelete: "cms", testimonialImport: "cms", reschedule: "bookings", reconcile: "payments", quiz: "academy", quizDelete: "academy", assignment: "academy", assignmentDelete: "academy", submissionReview: "academy", automation: "settings",
};

export async function POST(req: Request) {
  const admin = await currentAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  const parsed = Action.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid request" }, { status: 400 });
  const a = parsed.data;
  const m = MODULE_FOR[a.action];
  const needed = typeof m === "function" ? m(a as Record<string, unknown>) : m;
  if (!admin.perms.has(needed)) return NextResponse.json({ error: "You do not have permission for this action" }, { status: 403 });
  const sql = db();
  if (!sql) return NextResponse.json({ error: "Database not configured" }, { status: 503 });

  try {
    switch (a.action) {
      case "status":
        if (!STATUS[a.entity].includes(a.status)) return NextResponse.json({ error: "Invalid status" }, { status: 400 });
        if (a.entity === "membership") await sql.unsafe(`update memberships set status = $1, updated_at = now() where id = $2`, [a.status, a.id]);
        else await sql.unsafe(`update ${TABLE[a.entity]} set status = $1, admin_notes = coalesce($2, admin_notes), updated_at = now() where id = $3`, [a.status, a.notes ?? null, a.id]);
        await statusNotice(sql, a.entity, String(a.id), a.status).catch(() => undefined);
        break;
      case "markPaidManual":
        await sql.unsafe(`update ${TABLE[a.entity]} set payment_status = 'paid', status = case when $1 = 'order' then 'paid' when $1 = 'report' then 'in_preparation' when $1 = 'membership' then 'active' else 'confirmed' end, updated_at = now() where id = $2`, [a.entity, a.id]);
        if (a.entity === "membership") await sql`update memberships m set starts_at = coalesce(m.starts_at, now()), expires_at = coalesce(m.expires_at, now() + (p.duration_days || ' days')::interval) from membership_plans p where m.id = ${a.id} and p.code = m.plan_code`;
        await logPaymentEvent({ event: "payment.manual", source: "admin", payload: { entity: a.entity, id: a.id, reference: a.reference ?? null, by: admin.name } });
        await ensureInvoice(a.entity, String(a.id)).catch(() => undefined);
        break;
      case "tracking": {
        const [o] = await sql<{ name: string; email: string }[]>`update orders set courier = ${a.courier}, tracking_number = ${a.tracking}, status = 'shipped', updated_at = now() where id = ${a.id} returning name, email`;
        if (o) await notify("order", { id: a.id, email: o.email, name: o.name, title: "Your order has shipped", rows: [["Courier", a.courier], ["Tracking number", a.tracking]],
          customerFooter: "You can also see the status of every order in your Astro Raj account." }).catch(() => undefined);
        break;
      }
      case "serviceAmount": {
        // The confirmed dakshina for a pooja/havan request; the customer gets a private link to pay exactly this amount.
        const token = crypto.randomBytes(18).toString("base64url");
        const [b] = await sql<{ name: string; email: string; service_slug: string; payment_status: string; pay_token: string | null }[]>`
          update service_bookings set amount = ${a.amount}, quoted_at = now(), pay_token = coalesce(pay_token, ${token}),
            status = case when status = 'request' then 'confirmed' else status end, updated_at = now()
          where id = ${a.id} returning name, email, service_slug, payment_status, pay_token`;
        if (!b) return NextResponse.json({ error: "Booking not found" }, { status: 404 });
        if (a.amount > 0 && b.payment_status !== "paid") {
          const link = `${process.env.NEXT_PUBLIC_SITE_URL ?? "https://astroraj.org"}/pay/${a.id}?t=${b.pay_token}`;
          await notify("service", { id: a.id, email: b.email, name: b.name, title: "Your booking is confirmed — payment link", rows: [["Service", getService(b.service_slug)?.title ?? b.service_slug], ["Amount", `₹${a.amount.toLocaleString("en-IN")}`]],
            customerFooter: `Pay securely here: <a href="${link}" style="color:#9c4f2d">${link}</a>` }).catch(() => undefined);
        }
        break;
      }
      case "refund": {
        if (!razorpayEnabled()) return NextResponse.json({ error: "Razorpay not configured" }, { status: 503 });
        const [p] = await sql<{ amount: string; refunded_amount: string; entity_type: keyof typeof TABLE; entity_id: string }[]>`select amount, refunded_amount, entity_type, entity_id from payments where razorpay_payment_id = ${a.paymentId}`;
        if (!p) return NextResponse.json({ error: "Payment not found" }, { status: 404 });
        const remaining = Number(p.amount) - Number(p.refunded_amount);
        if ((a.amount ?? remaining) > remaining + 0.001) return NextResponse.json({ error: `Maximum refundable is ${remaining}` }, { status: 400 });
        const r = await refundPayment(a.paymentId, a.amount);
        const refunded = r.amount / 100;
        await sql`update payments set refunded_amount = refunded_amount + ${refunded}, status = case when refunded_amount + ${refunded} >= amount then 'refunded' else 'partially_refunded' end, updated_at = now() where razorpay_payment_id = ${a.paymentId}`;
        // Recorded as applied so the refund.processed webhook for the same refund is not counted twice
        await logPaymentEvent({ paymentId: a.paymentId, event: "refund.applied", source: "admin", amount: refunded, payload: { refund_id: r.id, by: admin.name } });
        if (refunded >= remaining) await sql.unsafe(`update ${TABLE[p.entity_type]} set status = 'refunded', payment_status = 'refunded', updated_at = now() where id = $1`, [p.entity_id]);
        break;
      }
      case "override":
        if (!getProduct(a.slug)) return NextResponse.json({ error: "Unknown product" }, { status: 404 });
        await sql`insert into product_overrides (slug, price, in_stock, stock_qty) values (${a.slug}, ${a.price ?? null}, ${a.inStock ?? null}, ${a.stockQty ?? null})
                  on conflict (slug) do update set price = excluded.price, in_stock = excluded.in_stock, stock_qty = excluded.stock_qty, updated_at = now()`;
        invalidatePrices(); revalidatePath(`/shop/${a.slug}`); revalidatePath("/shop");
        break;
      case "coupon":
        if (a.type === "percent" && a.value > 90) return NextResponse.json({ error: "Percentage coupons are capped at 90%" }, { status: 400 });
        await sql`insert into coupons (code, type, value, applies_to, min_amount, max_uses, expires_at, referrer_email, referrer_name)
                  values (${a.code}, ${a.type}, ${a.value}, ${a.appliesTo}, ${a.minAmount}, ${a.maxUses ?? null}, ${a.expiresAt ?? null}, ${a.referrerEmail?.toLowerCase() ?? null}, ${a.referrerName ?? null})`;
        break;
      case "couponToggle":
        await sql`update coupons set active = ${a.active} where code = ${a.code}`;
        break;
      case "enquiry":
        await sql`update enquiries set status = ${a.status} where id = ${a.id}`;
        break;
      case "price": {
        const ccy = a.currency.toUpperCase();
        if (!supportedCurrencies().includes(ccy)) return NextResponse.json({ error: `${ccy} is not enabled (SUPPORTED_CURRENCIES)` }, { status: 400 });
        if (a.amount == null) await sql`delete from price_list where key = ${a.key} and currency = ${ccy}`;
        else await sql`insert into price_list (key, currency, amount, compare_at, active) values (${a.key}, ${ccy}, ${a.amount}, ${a.compareAt ?? null}, ${a.active})
                       on conflict (key, currency) do update set amount = excluded.amount, compare_at = excluded.compare_at, active = excluded.active, updated_at = now()`;
        invalidatePrices(); revalidatePath("/", "layout");
        break;
      }
      case "cms": {
        const def = CMS_KEYS.find((k) => k.key === a.key);
        if (!def) return NextResponse.json({ error: "Unknown content key" }, { status: 400 });
        const v = def.schema.safeParse(a.value);
        if (!v.success) return NextResponse.json({ error: v.error.issues[0]?.message ?? "Invalid value" }, { status: 400 });
        if (v.data === null) await sql`delete from site_content where key = ${a.key}`;
        else await sql`insert into site_content (key, value) values (${a.key}, ${sql.json(v.data as never)}) on conflict (key) do update set value = excluded.value, updated_at = now()`;
        revalidatePath("/", "layout");
        break;
      }
      case "reportType":
        await sql`update report_types set active = ${a.active}, turnaround = coalesce(${a.turnaround ?? null}, turnaround) where code = ${a.code}`;
        revalidatePath("/reports");
        break;
      case "reportGenerate":
        await generateAutomatedReport(a.id);
        break;
      case "reportDeliver": {
        const r = await deliverReport(a.id);
        if (!r.ok) return NextResponse.json({ error: r.error }, { status: 400 });
        break;
      }
      case "plan":
        if (a.active && a.benefits.some((b) => /unlimited\s+(1[-‑ ]?on[-‑ ]?1|one[-‑ ]to[-‑ ]one|consult)/i.test(b)))
          return NextResponse.json({ error: "Memberships cannot include unlimited one-to-one consultations" }, { status: 400 });
        await sql`insert into membership_plans (code, name, summary, benefits, duration_days, active, sort, billing, billing_interval, razorpay_plan_id)
                  values (${a.code}, ${a.name}, ${a.summary}, ${sql.json(a.benefits)}, ${a.durationDays}, ${a.active}, ${a.sort}, ${a.billing}, ${a.billing === "recurring" ? a.billingInterval ?? "monthly" : null}, ${a.razorpayPlanId || null})
                  on conflict (code) do update set name = excluded.name, summary = excluded.summary, benefits = excluded.benefits, duration_days = excluded.duration_days, active = excluded.active, sort = excluded.sort,
                    billing = excluded.billing, billing_interval = excluded.billing_interval, razorpay_plan_id = excluded.razorpay_plan_id`;
        revalidatePath("/membership");
        break;
      case "membershipCancel": {
        const [m] = await sql<{ razorpay_subscription_id: string | null }[]>`select razorpay_subscription_id from memberships where id = ${a.id}`;
        if (!m) return NextResponse.json({ error: "Membership not found" }, { status: 404 });
        if (m.razorpay_subscription_id) await cancelSubscription(m.razorpay_subscription_id, true);
        await sql`update memberships set cancel_at_period_end = true, updated_at = now() where id = ${a.id}`;
        await logPaymentEvent({ subscriptionId: m.razorpay_subscription_id, event: "subscription.cancel_requested", source: "admin", payload: { membership: a.id, by: admin.name } });
        break;
      }
      case "lesson":
        if (!getCourse(a.courseSlug)) return NextResponse.json({ error: "Unknown course" }, { status: 404 });
        if (a.id) await sql`update course_lessons set module_title = ${a.moduleTitle}, title = ${a.title}, video_url = ${a.videoUrl ?? null}, duration = ${a.duration ?? null}, sort = ${a.sort}, free_preview = ${a.freePreview} where id = ${a.id}`;
        else await sql`insert into course_lessons (course_slug, module_title, title, video_url, duration, sort, free_preview) values (${a.courseSlug}, ${a.moduleTitle}, ${a.title}, ${a.videoUrl ?? null}, ${a.duration ?? null}, ${a.sort}, ${a.freePreview})`;
        break;
      case "reschedule": {
        if (!SLOT_TIMES.includes(a.slotTime)) return NextResponse.json({ error: "Choose a time between 09:00 and 19:30 IST on the half hour" }, { status: 400 });
        if (istSlotToDate(a.slotDate, a.slotTime).getTime() < Date.now()) return NextResponse.json({ error: "That time is in the past" }, { status: 400 });
        const result = await sql.begin(async (tx) => {
          await tx`select pg_advisory_xact_lock(hashtext(${`slot:${a.slotDate}:${a.slotTime}`}))`;
          const [b] = await tx<{ name: string; email: string; slot_date: string | null; slot_time: string | null; status: string }[]>`select name, email, to_char(slot_date, 'YYYY-MM-DD') as slot_date, slot_time, status from consultation_bookings where id = ${a.id} for update`;
          if (!b) return { error: "Booking not found", status: 404 } as const;
          if (["cancelled", "refunded", "completed"].includes(b.status)) return { error: `A ${b.status} booking cannot be rescheduled`, status: 409 } as const;
          const [{ taken }] = await tx<{ taken: number }[]>`select count(*)::int as taken from consultation_bookings where slot_date = ${a.slotDate} and slot_time = ${a.slotTime} and id <> ${a.id} and status not in ('cancelled','refunded') and (payment_status = 'paid' or created_at > now() - interval '20 minutes')`;
          if (taken) return { error: "That slot is already booked", status: 409 } as const;
          const note = `Rescheduled from ${b.slot_date ?? "-"} ${b.slot_time ?? ""} to ${a.slotDate} ${a.slotTime} IST by ${admin.name}`;
          await tx`update consultation_bookings set slot_date = ${a.slotDate}, slot_time = ${a.slotTime}, admin_notes = concat_ws(E'\n', admin_notes, ${note}::text), updated_at = now() where id = ${a.id}`;
          return { b } as const;
        });
        if ("error" in result) return NextResponse.json({ error: result.error }, { status: result.status });
        await notify("booking", { id: a.id, email: result.b.email, name: result.b.name, title: "Your consultation has been rescheduled",
          rows: [["Booking", a.id], ["New slot (IST)", `${a.slotDate} ${a.slotTime}`]], customerFooter: "Reply on WhatsApp if this time does not suit you." }).catch(() => undefined);
        break;
      }
      case "reconcile": {
        const r = await reconcilePayments(100);
        await sql`insert into admin_audit (actor, action, entity, entity_id, details) values (${admin.email ?? admin.role}, 'reconcile', 'payments', null, ${sql.json(r)})`;
        return NextResponse.json({ ok: true, result: r });
      }
      case "automation": {
        const r = await runDaily();
        await sql`insert into admin_audit (actor, action, entity, entity_id, details) values (${admin.email ?? admin.role}, 'automation', 'system', null, ${sql.json(r as never)})`;
        return NextResponse.json({ ok: true, result: r });
      }
      case "quiz":
        if (!getCourse(a.courseSlug)) return NextResponse.json({ error: "Unknown course" }, { status: 404 });
        if (a.id) await sql`update course_quizzes set title = ${a.title}, pass_percent = ${a.passPercent}, questions = ${sql.json(a.questions)}, sort = ${a.sort} where id = ${a.id}`;
        else await sql`insert into course_quizzes (course_slug, title, pass_percent, questions, sort) values (${a.courseSlug}, ${a.title}, ${a.passPercent}, ${sql.json(a.questions)}, ${a.sort})`;
        break;
      case "quizDelete":
        await sql`delete from course_quizzes where id = ${a.id}`;
        break;
      case "assignment":
        if (!getCourse(a.courseSlug)) return NextResponse.json({ error: "Unknown course" }, { status: 404 });
        if (a.id) await sql`update course_assignments set title = ${a.title}, brief = ${a.brief}, sort = ${a.sort} where id = ${a.id}`;
        else await sql`insert into course_assignments (course_slug, title, brief, sort) values (${a.courseSlug}, ${a.title}, ${a.brief}, ${a.sort})`;
        break;
      case "assignmentDelete":
        await sql`delete from course_assignments where id = ${a.id}`;
        break;
      case "submissionReview": {
        const [sub] = await sql<{ email: string }[]>`update assignment_submissions set status = ${a.status}, feedback = ${a.feedback || null}, reviewed_at = now() where id = ${a.id} returning email`;
        if (sub) await notify("service", { id: `ASG-${a.id}`, email: sub.email, name: sub.email.split("@")[0], title: a.status === "approved" ? "Your assignment is approved" : "Feedback on your assignment",
          rows: [["Result", a.status.replace("_", " ")], ...(a.feedback ? [["Feedback", a.feedback] as [string, string]] : [])], customerFooter: "Open your student dashboard to continue." }).catch(() => undefined);
        break;
      }
      case "testimonial":
        if (a.id) await sql`update testimonials set name = ${a.name}, location = ${a.location}, service = ${a.service}, quote = ${a.quote}, date_label = ${a.dateLabel}, published = ${a.published}, sort = ${a.sort}, updated_at = now() where id = ${a.id}`;
        else await sql`insert into testimonials (name, location, service, quote, date_label, published, sort) values (${a.name}, ${a.location}, ${a.service}, ${a.quote}, ${a.dateLabel}, ${a.published}, ${a.sort})`;
        revalidatePath("/", "layout");
        break;
      case "testimonialDelete":
        await sql`delete from testimonials where id = ${a.id}`;
        revalidatePath("/", "layout");
        break;
      case "testimonialImport": {
        // Copies the testimonials already on the site into the table (only when it is empty) so they can be edited.
        const [{ n }] = await sql<{ n: number }[]>`select count(*)::int as n from testimonials`;
        if (n) return NextResponse.json({ error: "Testimonials have already been imported" }, { status: 409 });
        let i = 0;
        for (const t of testimonials) await sql`insert into testimonials (name, location, service, quote, date_label, published, sort) values (${t.name}, ${t.location}, ${t.service}, ${t.quote}, ${t.date}, true, ${i++})`;
        revalidatePath("/", "layout");
        break;
      }
      case "lessonDelete":
        await sql`delete from course_lessons where id = ${a.id}`;
        break;
      case "certificate":
        if (!getCourse(a.courseSlug)) return NextResponse.json({ error: "Unknown course" }, { status: 404 });
        await issueCertificate(a.email, a.name, a.courseSlug);
        break;
      case "certificateRevoke":
        await sql`update certificates set revoked = ${a.revoked} where id = ${a.id}`;
        break;
      case "staff": {
        if (a.role === "owner" && admin.role !== "owner") return NextResponse.json({ error: "Only an owner can create owners" }, { status: 403 });
        const perms = a.permissions.filter((p) => MODULES.some((m) => m[0] === p));
        if (a.id) {
          await sql`update staff_users set name = ${a.name}, email = ${a.email.toLowerCase()}, role = ${a.role}, permissions = ${perms}, active = ${a.active} where id = ${a.id}`;
          if (a.password) await sql`update staff_users set password_hash = ${hashPassword(a.password)} where id = ${a.id}`;
        } else {
          if (!a.password) return NextResponse.json({ error: "Set an initial password (10+ characters)" }, { status: 400 });
          await sql`insert into staff_users (email, name, password_hash, role, permissions, active) values (${a.email.toLowerCase()}, ${a.name}, ${hashPassword(a.password)}, ${a.role}, ${perms}, ${a.active})`;
        }
        break;
      }
    }
    const { password: _pw, ...safe } = a as Record<string, unknown>; void _pw;
    await sql`insert into admin_audit (actor, action, entity, entity_id, details) values (${admin.email ?? admin.role}, ${a.action}, ${"entity" in a ? String(a.entity) : a.action},
              ${"id" in a && a.id != null ? String(a.id) : "slug" in a ? a.slug : "code" in a ? a.code : "key" in a ? a.key : "paymentId" in a ? a.paymentId : "email" in a ? a.email : null}, ${sql.json(safe as never)})`;
    return NextResponse.json({ ok: true });
  } catch (e) {
    const msg = (e as Error).message;
    return NextResponse.json({ error: /duplicate key/.test(msg) ? "That record already exists" : msg }, { status: 500 });
  }
}
