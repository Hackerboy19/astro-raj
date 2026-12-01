# Astro Raj — Digital Business Monetisation: Audit, Plan & Implementation

Status: implemented and tested on a local production build with PostgreSQL and a mock Razorpay gateway, and pushed to the development preview (astro-raj.vercel.app). It is **not live for customers** until the Vercel environment variables are set (see section 6).

Nothing here invents prices, policies or fulfilment:
- **Proposed membership prices** (₹199 / ₹499 / ₹999) are stored as unpublished drafts.
- **New report types** are unpublished and unpriced.
- **GST** stays off until a GSTIN and the accountant-approved rate are entered.

## 1. Architecture audit (before this phase)

| Area | Existing | Gap found |
|---|---|---|
| Consultations | Audio/video, 15/30 min, standard/urgent, real slot engine, birth form, Razorpay checkout, confirmation email, admin management, rescheduling, configurable `price_list` | Follow-up offers; invoices |
| Reports | Free automated Kundli PDF; paid expert reports (Detailed, Marriage matching, Career); Rajat Thakur's PDF upload, merge, delivery, email and secure download | Annual prediction type |
| Pooja & services | Requests with customer details; admin sets the amount and status | No way for the customer to pay the confirmed amount; no status notifications |
| Academy | Catalogue, purchase → automatic enrolment, lessons visible only to enrolled students, progress, certificates issued by admin | Quizzes, assignments, completion tracking |
| Store | Catalogue, cart, checkout, payment, in/out-of-stock overrides, tracking, refunds | Quantity-based inventory; order history and return requests for customers |
| Membership | Plans, prepaid one-time purchase, expiry date | Auto-renewal; cancellation; failed-payment handling; renewal reminders; members-only access |
| Account / CRM | Magic-link sign-in; courses, reports, consultations, membership, certificates, referral | Profile; notification preferences; orders; pooja bookings; support requests; invoices |
| Marketing | Coupons, referral codes | Consent capture; segments; abandoned checkout tracking; reminders; follow-ups; unsubscribe |
| Analytics | Monthly net revenue, consultation funnel, top products | Gross/refunds/net, AOV, repeat rate, new vs returning, category and campaign revenue, GA4 server-side purchases |
| Payments | Server-side order creation, HMAC signature check, webhook, idempotent `markPaid`, refunds | Reconciliation, transaction log, invoices/tax settings. **Bug found:** a refund issued from admin was counted again when Razorpay's refund webhook arrived |

## 2. Implementation by phase

| Phase | Delivered | Main files |
|---|---|---|
| 2. Consultation & payments | Transaction log (`payment_events`); reconciliation with Razorpay (admin button + daily job); refund double-count fix; invoice/receipt numbering `AR/2026-27/000001`; PDF invoices with optional GST (CGST+SGST or IGST); follow-up consultation email (opt-in only, no implied discount) | `lib/server/payments.ts`, `reconcile.ts`, `invoices.ts`, `app/api/payments/webhook`, `app/api/invoices` |
| 3. Reports | Annual Prediction (Varshaphal) type added as an unpublished, unpriced draft. Vastu report **not** added: Vastu is currently a consultation service with no report methodology defined | `db/schema.sql` |
| 4. Academy | Quizzes graded on the server (answers never sent to the browser); assignments with admin review and feedback emails; completion view (lessons + quizzes + assignments) before awarding a certificate | `lib/server/academy-access.ts`, `components/revenue/CourseWork.tsx`, admin Academy page |
| 5. Pooja & services | Admin confirms the amount → private pay link (`/pay/<id>?t=…`) emailed to the customer; payment at the server-held amount; schedule/complete/cancel notices; bookings in the customer dashboard | `app/(site)/pay/[id]`, `app/api/service-bookings/pay` |
| 6. Store | Quantity on hand (optional per product), checked live at checkout and decremented only after a captured payment; shipping notification with tracking; order history and invoices in the account; return/refund requests | `lib/server/prices.ts`, `commerce.ts`, inventory admin |
| 7. Membership | Razorpay Subscriptions (create, verify the subscription signature, renew via `subscription.charged`, past_due on failure, cancel at period end); prepaid fallback; access tied to paid, unexpired memberships; members-only content; renewal reminders; refuses "unlimited one-to-one consultation" benefits; ₹199/₹499/₹999 plans seeded as drafts | `lib/server/subscriptions.ts`, `app/api/payments/verify-subscription`, `app/api/account/membership` |
| 8. CRM & retention | Optional, never pre-ticked email/WhatsApp consent on every purchase form (time + source recorded); profile & preferences; support requests; signed one-click unsubscribe; segments with consent-filtered CSV export; abandoned checkout list + one email (opted-in only); consultation, renewal and course reminders; all through a daily Vercel Cron, each message sent at most once | `lib/server/consent.ts`, `automation.ts`, `app/admin/(panel)/marketing`, `vercel.json` |
| 9. Revenue analytics | Revenue dashboard covering: gross, refunds, net, AOV, paid transactions, repeat-purchase rate, new and returning customers, revenue by category, course vs product, checkout conversion per flow, campaign (UTM / gclid) and coupon performance, 30-day chart. All figures come from confirmed `payments` rows. GA4 server-side purchase events | `lib/admin/revenue.ts`, `app/admin/(panel)/revenue`, `lib/server/ga4.ts`, `components/analytics/UtmCapture.tsx` |
| 10. QA & security | See section 4 | `scripts/smoke-test-v3.mjs`, `scripts/e2e-mobile-checkout.py` |

The new admin modules (**Revenue**, **Marketing**) sit behind role permissions (`analytics`, `marketing`), and every admin action is audit-logged, including segment exports.

## 3. Payment and data safety

- **Never paid on a redirect.** An entity becomes paid only after the HMAC checkout signature, a signed webhook, or Razorpay confirms a captured payment during reconciliation.
- **Server-held amounts.** Pooja pay links and subscriptions use amounts stored on the server; nothing from the browser is trusted.
- **Idempotent.** A repeated verification or webhook is logged as `duplicate.ignored`. Refunds are applied once per refund id.
- **Secrets stay server-side.** Only the public key id reaches the browser.
- **Birth details stay private.** They are not included in emails, exports or the CSV. Segment exports contain only name, contact details and consent date, and only for customers who opted in to that channel.
- **Customer isolation.** Customers can only see or download their own invoices, reports, bookings and memberships (tested).

## 4. Test results (local production build)

| Suite | Result |
|---|---|
| `scripts/smoke-test-v3.mjs`: monetisation (consent, attribution, transaction log, invoices + GST, reconciliation, refund vs webhook, inventory quantities, subscriptions incl. renewal, failure, cancel, expiry, pooja pay links, account, unsubscribe, quizzes/assignments, reminders once, segments, staff permissions, revenue = database) | **61 / 61** |
| `scripts/smoke-test.mjs` (bookings, payments, orders, refunds, admin) | **43 / 43** |
| `scripts/smoke-test-v2.mjs` (pricing, reports, memberships, academy, CMS, staff, testimonials, concurrency, rescheduling) | **77 / 77** |
| Kundli engine checks | pass |
| ESLint, TypeScript, production build | clean |
| Mobile checkout (390 × 844, touch) | Cart → checkout validates; 2 opt-in boxes unticked; order created on the server (200); booking engine reaches the birth-details step with 18 real slots; reports page and account login render; no overflow; no page errors |

## 5. Business decisions needed before going live

1. **Membership:** approve the plan names, prices (₹199 / ₹499 / ₹999 proposed) and **benefits**. Benefits are currently empty and must not include unlimited one-to-one consultations. Then publish each plan in Admin → Memberships and set its price in Pricing.
2. **Auto-renewal:** ask Razorpay to enable **Subscriptions** on the account. Create one plan per membership in Razorpay, paste the `plan_…` ids into Admin, and set `RAZORPAY_SUBSCRIPTIONS=1`. Until then, plans sell as prepaid periods with renewal reminders.
3. **Report prices and publication:** Detailed Kundli, Marriage matching, Career and Annual prediction are all unpriced. Decide whether a Vastu report should exist and what it requires (for example a floor plan).
4. **Tax:** with the accountant, decide GST registration, GSTIN, rate, and whether prices include tax. Enter them in Website content → Invoice & tax settings. Until then receipts carry no tax.
5. **Follow-up offer:** enable it and set the delay in Website content if wanted. It invites a follow-up at the published prices.
6. **WhatsApp:** consent is recorded and the admin gets wa.me follow-up links for opted-in customers. Automated WhatsApp messages would need the WhatsApp Business API with approved templates. That was not set up, so no automated WhatsApp messages are sent.
7. **Certification documents:** product certificate labels shown on the store must match the documents held for each item.

## 6. Configuration to go live (Vercel → Environment Variables)

- `DATABASE_URL`, then run `npm run db:migrate` once. It only adds tables and columns.
- `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`, `CUSTOMER_SESSION_SECRET`
- `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`
  - Webhook URL: `/api/payments/webhook`
  - Events: payment.captured, payment.failed, refund.processed, subscription.activated, subscription.charged, subscription.pending, subscription.halted, subscription.cancelled, subscription.completed
- `RESEND_API_KEY`, `NOTIFY_FROM`
- `CRON_SECRET`. The schedule is in `vercel.json`: daily 03:30 UTC (09:00 IST).
- Optional: `RAZORPAY_SUBSCRIPTIONS=1`, `GA4_API_SECRET`

Then run one **Razorpay test-mode** purchase per flow on the preview (consultation, store, report, pooja pay link, membership) before switching to live keys.
