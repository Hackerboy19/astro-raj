import "server-only";

/**
 * Customer segments. Each is SQL over real records; marketing exports add the matching consent filter so only
 * customers who opted in to that channel are ever exported for promotions.
 */
const PAID = `(select lower(email) email, created_at, 'consultation' k from consultation_bookings where payment_status = 'paid'
  union all select lower(email), created_at, 'order' from orders where payment_status = 'paid'
  union all select lower(email), created_at, 'report' from report_orders where payment_status = 'paid'
  union all select lower(email), created_at, 'membership' from memberships where payment_status = 'paid'
  union all select lower(email), created_at, 'service' from service_bookings where payment_status = 'paid')`;

export const SEGMENTS = {
  all: { label: "All customers", where: "true" },
  buyers: { label: "Paying customers", where: `c.email in (select email from ${PAID} x)` },
  repeat: { label: "Repeat customers (2+ purchases)", where: `c.email in (select email from ${PAID} x group by 1 having count(*) >= 2)` },
  consulted_no_report: { label: "Consulted, never bought a report", where: `c.email in (select lower(email) from consultation_bookings where payment_status = 'paid') and c.email not in (select lower(email) from report_orders where payment_status = 'paid')` },
  report_buyers: { label: "Report buyers", where: `c.email in (select lower(email) from report_orders where payment_status = 'paid')` },
  students: { label: "Academy students", where: `c.email in (select lower(email) from enrolments where status = 'active')` },
  members: { label: "Active members", where: `c.email in (select lower(email) from memberships where payment_status = 'paid' and status in ('active','past_due') and expires_at > now())` },
  lapsed_members: { label: "Lapsed members (ended in last 90 days)", where: `c.email in (select lower(email) from memberships where payment_status = 'paid' and expires_at between now() - interval '90 days' and now()) and c.email not in (select lower(email) from memberships where payment_status = 'paid' and expires_at > now())` },
  dormant: { label: "Dormant (no purchase in 180 days)", where: `c.email in (select email from ${PAID} x group by 1 having max(created_at) < now() - interval '180 days')` },
  enquired_never_bought: { label: "Enquired but never purchased", where: `c.email in (select lower(email) from enquiries where email is not null) and c.email not in (select email from ${PAID} x)` },
} as const;
export type SegmentKey = keyof typeof SEGMENTS;
export const CONSENT = { email: "c.marketing_email", whatsapp: "c.marketing_whatsapp", none: "true" } as const;
