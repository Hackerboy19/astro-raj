import { NextResponse } from "next/server";
import { recordConsent } from "@/lib/server/consent";
import { serviceBookingSchema, fieldErrors } from "@/lib/validation";
import { getService } from "@/lib/content";
import { db, newId, upsertCustomer } from "@/lib/server/db";
import { emailEnabled, notify } from "@/lib/server/notify";
import { rateLimit } from "@/lib/server/rate-limit";
import { inr } from "@/lib/format";

/**
 * Pooja, Diksha and Vastu bookings. These are saved as confirmed REQUESTS at the published
 * "starting from" price; the team confirms muhurat / scope and the final amount before payment
 * (the previous site did not publish fixed checkout prices for these services).
 */
export async function POST(req: Request) {
  const limited = rateLimit(req, "service-bookings", 8, 10 * 60_000);
  if (limited) return limited;
  const parsed = serviceBookingSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Please check the highlighted fields", fields: fieldErrors(parsed.error) }, { status: 422 });
  const v = parsed.data;
  const service = getService(v.serviceSlug);
  if (!service) return NextResponse.json({ error: "Unknown service" }, { status: 400 });
  if (v.mode === "offline" && service.offlineAvailable === false) return NextResponse.json({ error: "In-person participation is not offered for this service" }, { status: 400 });
  if (v.mode === "online" && service.onlineAvailable === false) return NextResponse.json({ error: "Online participation is not offered for this service" }, { status: 400 });

  const sql = db();
  if (!sql && !emailEnabled()) return NextResponse.json({ error: "Online booking is temporarily unavailable. Please WhatsApp us." }, { status: 503 });

  const id = newId("S");
  const details = {
    gotra: v.gotra, sankalpNames: v.sankalpNames, intention: v.intention,
    propertyType: v.propertyType, propertyCity: v.propertyCity, propertySize: v.propertySize, notes: v.notes,
  };
  try {
    if (sql) {
      const customerId = await upsertCustomer(sql, { email: v.email, name: v.name, phone: v.phone, country: v.country });
      await recordConsent(v.email, { marketingEmail: v.marketingEmail, marketingWhatsapp: v.marketingWhatsapp }, "service-form");
      await sql`insert into service_bookings (id, customer_id, service_slug, category, name, email, phone, country, mode, preferred_date, details, amount)
        values (${id}, ${customerId}, ${service.slug}, ${service.categoryId}, ${v.name}, ${v.email}, ${v.phone}, ${v.country}, ${v.mode}, ${v.preferredDate || null},
                ${sql.json(details)}, ${service.priceStartingFrom})`;
    }
    await notify("service", {
      id, email: v.email, name: v.name, title: `${service.title} booking request received`,
      rows: [["Service", service.title], ["Participation", v.mode === "online" ? "Online (live Sankalp)" : "In-person"], ["Preferred date", v.preferredDate || "Auspicious muhurat to be suggested"], ["Starting from", inr(service.priceStartingFrom)]],
      customerFooter: "Guruji's team will confirm the muhurat, final dakshina and next steps on WhatsApp.",
    });
    return NextResponse.json({ id });
  } catch (e) {
    console.error("service booking failed", id, (e as Error).message);
    return NextResponse.json({ error: "We could not save your request. Please try again or WhatsApp us." }, { status: 500 });
  }
}
