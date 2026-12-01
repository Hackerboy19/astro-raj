import "server-only";
import { db } from "./db";
import { sendCustomerEmail, escapeHtml } from "./notify";
import { unsubscribeUrl } from "./consent";
import { reconcilePayments } from "./reconcile";
import { getContent } from "./content-store";
import { getCourse, getService } from "@/lib/content";

const SITE = () => process.env.NEXT_PUBLIC_SITE_URL ?? "https://astroraj.org";
type Sql = NonNullable<ReturnType<typeof db>>;

/** Claims a (kind, entity) slot in notification_log; false when that message was already sent — so each runs once. */
async function claim(sql: Sql, kind: string, entityId: string, email: string) {
  const r = await sql`insert into notification_log (kind, entity_id, email) values (${kind}, ${entityId}, ${email}) on conflict (kind, entity_id) do nothing returning id`;
  return r.length > 0;
}
async function sent(sql: Sql, kind: string, entityId: string, ok: boolean) {
  await sql`update notification_log set sent = ${ok} where kind = ${kind} and entity_id = ${entityId}`;
}
const link = (href: string, label: string) => `<a href="${href}" style="color:#9c4f2d">${escapeHtml(label)}</a>`;

/**
 * Daily automation (Vercel Cron → /api/cron/daily). Service reminders go to customers who keep "reminders" on;
 * marketing messages (abandoned checkout, follow-up offers) go only to customers who opted in, with an unsubscribe link.
 */
export async function runDaily(now = new Date()) {
  const sql = db();
  if (!sql) return { skipped: true };
  const out: Record<string, number | object> = {};
  out.reconcile = await reconcilePayments(100);

  // Expire memberships whose paid period has ended
  out.membershipsExpired = (await sql`update memberships set status = 'expired', updated_at = now()
    where status in ('active', 'past_due') and expires_at < now() returning id`).length;

  // Consultation reminders — the day before (IST)
  const tomorrow = new Date(now.getTime() + 5.5 * 3600e3 + 864e5).toISOString().slice(0, 10);
  let n = 0;
  for (const b of await sql<{ id: string; name: string; email: string; service_slug: string; slot_time: string; call_type: string | null; mode: string }[]>`
      select b.id, b.name, b.email, b.service_slug, b.slot_time, b.call_type, b.mode from consultation_bookings b
      left join customers c on c.email = lower(b.email)
      where b.slot_date = ${tomorrow} and b.status in ('confirmed', 'scheduled') and coalesce(c.reminders, true)`) {
    if (!(await claim(sql, "booking_reminder", b.id, b.email))) continue;
    const ok = await sendCustomerEmail(b.email, `Reminder: your consultation tomorrow at ${b.slot_time} IST`, `Hari Om ${b.name.split(" ")[0]}, your consultation is tomorrow`,
      [["Booking", b.id], ["Service", getService(b.service_slug)?.title ?? b.service_slug], ["Time (IST)", `${tomorrow} ${b.slot_time}`], ["Format", b.mode === "offline" ? "In person" : (b.call_type ?? "online")]],
      "Please keep your birth details and questions ready. To reschedule, reply on WhatsApp with your booking ID.");
    await sent(sql, "booking_reminder", b.id, ok); n++;
  }
  out.bookingReminders = n;

  // Membership renewal reminders — 7 days before a prepaid period ends (or when auto-renew was cancelled)
  n = 0;
  for (const m of await sql<{ id: string; name: string; email: string; expires_at: Date; plan: string }[]>`
      select m.id, m.name, m.email, m.expires_at, p.name as plan from memberships m join membership_plans p on p.code = m.plan_code
      left join customers c on c.email = lower(m.email)
      where m.payment_status = 'paid' and m.status = 'active' and m.expires_at between now() and now() + interval '7 days'
        and (m.razorpay_subscription_id is null or m.cancel_at_period_end) and coalesce(c.reminders, true)`) {
    const key = `${m.id}:${new Date(m.expires_at).toISOString().slice(0, 10)}`;
    if (!(await claim(sql, "renewal_reminder", key, m.email))) continue;
    const ok = await sendCustomerEmail(m.email, "Your Astro Raj membership ends soon", `Hari Om ${m.name.split(" ")[0]}, your ${m.plan} membership ends on ${new Date(m.expires_at).toLocaleDateString("en-IN")}`,
      [["Membership", m.id], ["Plan", m.plan]], `To keep your benefits, renew from ${link(`${SITE()}/membership`, "the membership page")}.`);
    await sent(sql, "renewal_reminder", key, ok); n++;
  }
  out.renewalReminders = n;

  // Course nudges — enrolled 7+ days, lessons published, no progress in 14 days (once per enrolment)
  n = 0;
  for (const e of await sql<{ id: number; name: string; email: string; course_slug: string }[]>`
      select e.id, e.name, e.email, e.course_slug from enrolments e left join customers c on c.email = lower(e.email)
      where e.status = 'active' and e.created_at < now() - interval '7 days' and coalesce(c.reminders, true)
        and exists (select 1 from course_lessons l where l.course_slug = e.course_slug)
        and not exists (select 1 from lesson_progress p join course_lessons l on l.id = p.lesson_id
                        where p.email = e.email and l.course_slug = e.course_slug and p.completed_at > now() - interval '14 days')`) {
    if (!(await claim(sql, "course_nudge", String(e.id), e.email))) continue;
    const title = getCourse(e.course_slug)?.title ?? e.course_slug;
    const ok = await sendCustomerEmail(e.email, `Continue your course: ${title}`, `Hari Om ${e.name.split(" ")[0]}, your lessons are waiting`,
      [["Course", title]], `Pick up where you left off in ${link(`${SITE()}/account/courses/${e.course_slug}`, "your student dashboard")}.`);
    await sent(sql, "course_nudge", String(e.id), ok); n++;
  }
  out.courseNudges = n;

  // Abandoned checkouts — opted-in customers only, 2–48 hours after an unpaid checkout, one message each
  n = 0;
  for (const a of await sql<{ entity: string; id: string; name: string; email: string; what: string }[]>`
      select 'order' as entity, o.id, o.name, o.email, 'your store order' as what from orders o join customers c on c.email = lower(o.email)
        where o.payment_status = 'unpaid' and o.status = 'pending_payment' and o.created_at between now() - interval '48 hours' and now() - interval '2 hours' and c.marketing_email
      union all
      select 'report', r.id, r.name, r.email, 'your report order' from report_orders r join customers c on c.email = lower(r.email)
        where r.payment_status = 'unpaid' and r.status = 'pending_payment' and r.created_at between now() - interval '48 hours' and now() - interval '2 hours' and c.marketing_email`) {
    if (!(await claim(sql, "abandoned_checkout", a.id, a.email))) continue;
    const ok = await sendCustomerEmail(a.email, "You left something behind at Astro Raj", `Hari Om ${a.name.split(" ")[0]}, ${a.what} is not complete yet`,
      [["Reference", a.id]], `If you still wish to go ahead, you can start again from ${link(`${SITE()}${a.entity === "order" ? "/cart" : "/reports"}`, a.entity === "order" ? "your cart" : "the reports page")}. If you had trouble paying, reply on WhatsApp and we will help.`,
      unsubscribeUrl(a.email));
    await sent(sql, "abandoned_checkout", a.id, ok); n++;
  }
  out.abandonedCheckout = n;

  // Follow-up consultation invitation (opt-in, configurable)
  const fu = await getContent("followUpOffer");
  n = 0;
  if (fu.enabled) {
    for (const b of await sql<{ id: string; name: string; email: string }[]>`
        select b.id, b.name, b.email from consultation_bookings b join customers c on c.email = lower(b.email)
        where b.status = 'completed' and c.marketing_email and b.updated_at < now() - make_interval(days => ${fu.daysAfter})
          and b.updated_at > now() - make_interval(days => ${fu.daysAfter + 14})`) {
      if (!(await claim(sql, "followup", b.id, b.email))) continue;
      const ok = await sendCustomerEmail(b.email, "A follow-up with Astrologer Rajat Thakur", `Hari Om ${b.name.split(" ")[0]}`,
        [["Previous consultation", b.id]], `${escapeHtml(fu.message)}<br><br>${link(`${SITE()}/book-consultation`, "Book a follow-up consultation")}`, unsubscribeUrl(b.email));
      await sent(sql, "followup", b.id, ok); n++;
    }
  }
  out.followUps = n;
  return out;
}
