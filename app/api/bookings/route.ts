import { NextResponse } from "next/server";
import { recordConsent } from "@/lib/server/consent";
import { consultationBookingSchema, fieldErrors } from "@/lib/validation";
import { getService, getTier, isConsultationService } from "@/lib/content";
import { db, newId, upsertCustomer } from "@/lib/server/db";
import { createRazorpayOrder, publicKeyId, razorpayEnabled } from "@/lib/server/razorpay";
import { recordPaymentIntent } from "@/lib/server/payments";
import { emailEnabled, notify } from "@/lib/server/notify";
import { isSlotAllowed } from "@/lib/scheduling";
import { rateLimit } from "@/lib/server/rate-limit";
import { formatMoney } from "@/lib/currency";
import { resolvePrice, supportedCurrencies } from "@/lib/server/prices";

export async function POST(req: Request) {
  const limited = rateLimit(req, "bookings", 8, 10 * 60_000);
  if (limited) return limited;

  const body = await req.json().catch(() => null);
  const parsed = consultationBookingSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Please check the highlighted fields", fields: fieldErrors(parsed.error) }, { status: 422 });
  const v = parsed.data;

  const service = getService(v.serviceSlug);
  if (!service || (v.mode === "online" && !isConsultationService(service))) {
    return NextResponse.json({ error: "This service cannot be booked through the consultation engine." }, { status: 400 });
  }

  // Price is always resolved on the server from the published pricing matrix.
  const tier = v.mode === "online" ? getTier(`${v.callType}-${v.duration}-${v.urgency}`) : undefined;
  if (v.mode === "online" && !tier) return NextResponse.json({ error: "Unknown consultation option" }, { status: 400 });
  let currency = v.currency && supportedCurrencies().includes(v.currency) ? v.currency : "INR";
  let priced = tier ? await resolvePrice(`consult:${tier.id}`, currency) : null;
  if (tier && !priced) { currency = "INR"; priced = await resolvePrice(`consult:${tier.id}`, "INR"); }
  const amount = priced?.amount ?? 0;
  const inr = (n: number) => formatMoney(n, currency);

  const urgencyRule = v.mode === "offline" ? "offline" : v.urgency!;
  if (!isSlotAllowed(v.slotDate, v.slotTime, urgencyRule)) {
    return NextResponse.json({ error: "That date or time is no longer available. Please choose another slot.", fields: { slotTime: "Slot unavailable" } }, { status: 409 });
  }

  const sql = db();
  if (!sql && !emailEnabled()) {
    return NextResponse.json({ error: "Online booking is temporarily unavailable. Please WhatsApp us to book your slot." }, { status: 503 });
  }

  const id = newId("C");
  try {
    if (sql) {
      // Check-and-insert inside one transaction holding a per-slot advisory lock, so two people submitting the
      // same slot at the same moment cannot both get it.
      const clash = await sql.begin(async (tx) => {
        await tx`select pg_advisory_xact_lock(hashtext(${`slot:${v.slotDate}:${v.slotTime}`}))`;
        const [{ taken }] = await tx<{ taken: number }[]>`
          select count(*)::int as taken from consultation_bookings
          where slot_date = ${v.slotDate} and slot_time = ${v.slotTime} and status not in ('cancelled','refunded')
            and (payment_status = 'paid' or created_at > now() - interval '20 minutes')`;
        if (taken > 0) return true;
        const customerId = await upsertCustomer(tx as unknown as typeof sql, { email: v.email, name: v.name, phone: v.phone, country: v.country });
        await recordConsent(v.email, { marketingEmail: v.marketingEmail, marketingWhatsapp: v.marketingWhatsapp }, "consultation-form");
        await tx`
          insert into consultation_bookings (id, customer_id, name, email, phone, country, service_slug, mode, call_type, duration_minutes, urgency, tier_id, amount, currency,
            slot_date, slot_time, user_timezone, birth_date, birth_time, birth_time_unsure, birth_place, query, status, payment_status)
          values (${id}, ${customerId}, ${v.name}, ${v.email}, ${v.phone}, ${v.country}, ${service.slug}, ${v.mode}, ${v.callType ?? null}, ${v.duration ?? null},
            ${v.urgency ?? null}, ${tier?.id ?? null}, ${amount}, ${currency}, ${v.slotDate}, ${v.slotTime}, ${v.userTimezone ?? null}, ${v.birthDate}, ${v.birthTime || null},
            ${v.birthTimeUnsure}, ${tx.json(v.birthPlace)}, ${v.query}, ${v.mode === "offline" ? "request" : "pending_payment"}, 'unpaid')`;
        return false;
      });
      if (clash) return NextResponse.json({ error: "Someone just booked this slot. Please choose another time.", fields: { slotTime: "Slot taken" } }, { status: 409 });
    }

    const summary: [string, string][] = [
      ["Service", service.title],
      ["Format", v.mode === "offline" ? "In-person (office / on-site)" : `${v.callType} · ${v.duration} min · ${v.urgency}`],
      ["Preferred slot (IST)", `${v.slotDate} ${v.slotTime}`],
      ["Phone", v.phone],
    ];

    if (v.mode === "online" && razorpayEnabled()) {
      try {
        const order = await createRazorpayOrder(amount, id, { entity: "consultation", id, service: service.slug }, currency);
        if (sql) {
          await sql`update consultation_bookings set razorpay_order_id = ${order.id} where id = ${id}`;
          await recordPaymentIntent("consultation", id, order.id, amount, currency);
        }
        return NextResponse.json({ id, amount, currency, payment: { provider: "razorpay", keyId: publicKeyId(), orderId: order.id, amount: order.amount, currency: order.currency } });
      } catch (e) {
        // Gateway unreachable: keep the booking as a request so the customer is never lost.
        console.error("razorpay order failed", id, (e as Error).message);
        if (sql) await sql`update consultation_bookings set status = 'request', admin_notes = 'Payment gateway unavailable at booking time — send payment link' where id = ${id}`;
      }
    }

    // Offline request, or online payment gateway not configured yet: save + notify, team confirms on WhatsApp.
    await notify("booking", {
      id, email: v.email, name: v.name, title: v.mode === "offline" ? "In-person consultation request received" : "Consultation request received",
      rows: [...summary, ["Amount", amount ? inr(amount) : "To be confirmed"]],
      customerFooter: "Our Rishikesh team will confirm your slot and share payment details on WhatsApp shortly.",
    });
    return NextResponse.json({ id, amount, currency, payment: null });
  } catch (e) {
    console.error("booking failed", id, (e as Error).message);
    return NextResponse.json({ error: "We could not save your booking. Please try again or WhatsApp us." }, { status: 500 });
  }
}
