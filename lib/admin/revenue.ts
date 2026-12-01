import "server-only";
import { q } from "./queries";

/**
 * Revenue metrics computed only from Razorpay-confirmed payments (payments.status captured / refunded) plus
 * manually-recorded offline payments are excluded unless they appear in payments. Amounts are per currency.
 */
const CAPTURED = `p.status in ('captured','partially_refunded','refunded')`;

export async function revenueSummary(days: number) {
  const since = `now() - interval '${Math.max(1, Math.min(days, 3650))} days'`;
  const [totals, byCat, orderSplit, conv, customers, campaigns, coupons, daily] = await Promise.all([
    q<{ currency: string; gross: string; refunds: string; n: number }>(`select p.currency, sum(p.amount) gross, sum(p.refunded_amount) refunds, count(*)::int n from payments p where ${CAPTURED} and p.created_at > ${since} group by 1 order by 2 desc`),
    q<{ category: string; currency: string; gross: string; refunds: string; n: number }>(`select p.entity_type category, p.currency, sum(p.amount) gross, sum(p.refunded_amount) refunds, count(*)::int n from payments p where ${CAPTURED} and p.created_at > ${since} group by 1, 2 order by 3 desc`),
    // Store orders split into course vs product revenue (line totals before order-level discount/shipping)
    q<{ kind: string; currency: string; amount: string; units: number }>(`select i->>'kind' kind, o.currency, sum((i->>'unitPrice')::numeric * (i->>'qty')::int) amount, sum((i->>'qty')::int)::int units
      from orders o join payments p on p.entity_id = o.id and p.entity_type = 'order', jsonb_array_elements(o.items) i where ${CAPTURED} and p.created_at > ${since} group by 1, 2`),
    q<{ kind: string; created: number; paid: number }>(`
      select 'Consultations' kind, count(*)::int created, count(*) filter (where payment_status = 'paid')::int paid from consultation_bookings where created_at > ${since} and mode = 'online'
      union all select 'Store checkouts', count(*)::int, count(*) filter (where payment_status = 'paid')::int from orders where created_at > ${since}
      union all select 'Report orders', count(*)::int, count(*) filter (where payment_status = 'paid')::int from report_orders where created_at > ${since}
      union all select 'Memberships', count(*)::int, count(*) filter (where payment_status = 'paid')::int from memberships where created_at > ${since}
      union all select 'Pooja requests → paid', count(*)::int, count(*) filter (where payment_status = 'paid')::int from service_bookings where created_at > ${since}`),
    q<{ buyers: number; repeat: number; new_in_period: number; returning_in_period: number }>(`
      with paid as (
        select lower(email) email, created_at from consultation_bookings where payment_status = 'paid'
        union all select lower(email), created_at from orders where payment_status = 'paid'
        union all select lower(email), created_at from report_orders where payment_status = 'paid'
        union all select lower(email), created_at from memberships where payment_status = 'paid'
        union all select lower(email), created_at from service_bookings where payment_status = 'paid'),
      per as (select email, count(*) n, min(created_at) first_at, max(created_at) last_at from paid group by 1)
      select count(*)::int buyers, count(*) filter (where n >= 2)::int repeat,
             count(*) filter (where first_at > ${since})::int new_in_period,
             count(*) filter (where first_at <= ${since} and last_at > ${since})::int returning_in_period from per`),
    q<{ source: string; medium: string; campaign: string; currency: string; revenue: string; n: number }>(`select coalesce(p.attribution->>'source','(direct / none)') source, coalesce(p.attribution->>'medium','') medium, coalesce(p.attribution->>'campaign','') campaign, p.currency,
      sum(p.amount - p.refunded_amount) revenue, count(*)::int n from payments p where ${CAPTURED} and p.created_at > ${since} group by 1,2,3,4 order by 5 desc limit 20`),
    q<{ code: string; referrer: string | null; uses: number; discount: string; revenue: string }>(`select r.code, c.referrer_email referrer, count(*)::int uses, sum(r.discount) discount, coalesce(sum(o.total),0) revenue
      from coupon_redemptions r left join coupons c on c.code = r.code left join orders o on o.id = r.entity_id where r.created_at > ${since} group by 1,2 order by 5 desc limit 20`),
    q<{ d: string; currency: string; net: string }>(`select to_char(date_trunc('day', p.created_at at time zone 'Asia/Kolkata'), 'DD Mon') d, p.currency, sum(p.amount - p.refunded_amount) net
      from payments p where ${CAPTURED} and p.created_at > now() - interval '30 days' group by date_trunc('day', p.created_at at time zone 'Asia/Kolkata'), 2 order by date_trunc('day', p.created_at at time zone 'Asia/Kolkata')`),
  ]);
  return { totals, byCat, orderSplit, conv, customers, campaigns, coupons, daily };
}
