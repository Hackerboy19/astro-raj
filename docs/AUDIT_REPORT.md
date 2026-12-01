# Astro Raj — Full Website Audit, Verification & Fixes

Date: 1 Dec 2026. Environment: development preview, tested locally against a production build (`next build && next start`) with PostgreSQL and a mock Razorpay. Nothing was deployed to astroraj.org.

## A. Overall status

| | |
|---|---|
| **Fully verified** | All 18 required pages × 6 viewports; 31 animation behaviours measured in the browser; booking journey up to payment; payment verification, idempotency and refunds against the mock gateway; forms; WhatsApp links; admin modules; SEO crawl of 179 URLs; Lighthouse on 8 pages |
| **Partially verified** | Safari (WebKit can't be downloaded in this sandbox, so this was tested in Chromium only); INP (no real-user data — lab TBT is reported instead) |
| **Blocked by credentials** | Live Razorpay (real checkout window, webhooks from Razorpay), Resend email delivery, magic-link customer sign-in on the preview, and the preview database (`DATABASE_URL` not set on Vercel) |

## B. Audit summary

| Checks executed | Count | Result |
|---|---|---|
| Page × viewport browser checks (status, H1, images, overflow, console, hidden content, touch targets) | 108 | 108 clean |
| Animation and interaction measurements in the browser | 31 | 31 pass (3 behaviours fixed) |
| Booking-engine journey steps (no payment) | 8 | 8 pass |
| Backend/API tests (`smoke-test.mjs` 43 + `smoke-test-v2.mjs` 77) | 120 | 120 pass |
| Kundli engine self-checks | all | pass |
| SEO crawl: sitemap URLs / internal links | 179 / 180 | 0 errors |
| Lighthouse runs | 9 | accessibility 100 on all |
| Lint / type-check / production build | 3 | clean (lint was unusable before) |

| Findings | Count |
|---|---|
| Issues found (FAIL / NOT IMPLEMENTED / PARTIAL) | 22 |
| Fixed and re-verified in this pass | 20 |
| Remaining (need credentials, a device or client approval) | 2 (services copy editing, Safari) |

### Audit checklist (items that were not PASS on first check)

| # | Feature | Expected | Found | Status → after | Files |
|---|---|---|---|---|---|
| 1 | Simultaneous bookings | Only one booking per slot | Slot check and insert were separate queries, so two requests arriving together could both succeed | **FAIL → FIXED**: both now run in one transaction holding a per-slot lock. Tested: 3 simultaneous requests → one 200, two 409 | `app/api/bookings/route.ts` |
| 2 | Button hover lift | Lift on hover, press on click | Lift rules targeted `.btn`, but buttons use `.btn-gold` / `.btn-ghost`, so they never lifted (only the arrow moved) | **FAIL → FIXED**; also limited to devices with a mouse | `app/globals.css` |
| 3 | Service, course and product card hover | Card lifts, image zooms | After the entrance animation, GSAP left inline `translate:none`, which blocked Tailwind's hover lift | **FAIL → FIXED**: revealed elements are handed back to CSS | `components/motion/MotionRoot.tsx`, `globals.css` |
| 4 | Reveals near the page bottom | All content becomes visible | Opening or closing an FAQ changed the page height, the scroll-trigger positions went stale, and the last footer row stayed invisible | **FAIL → FIXED**: positions refresh when the page height changes, plus a fallback that reveals everything at the real page bottom | `MotionRoot.tsx` |
| 5 | Light theme in customer emails | Light Vedic palette | Booking/order emails still used the dark navy/gold template | **FAIL → FIXED** | `lib/server/notify.ts` |
| 6 | Light theme in PDFs (Kundli, reports, certificates) | Light palette | Navy header band | **FAIL → FIXED**; current-Mahadasha highlight re-coloured | `lib/server/pdf.ts`, `reports.ts` |
| 7 | PDF characters | Readable degrees | Arc-minute sign (′) and "≤" printed as empty boxes in the Kundli PDF | **FAIL → FIXED**: font-aware stand-ins | `lib/server/pdf.ts` |
| 8 | FAQ page | A dedicated page | Missing (FAQs only appeared on the homepage) | **NOT IMPLEMENTED → FIXED**: `/faq`, with the FAQ schema moved there so it isn't duplicated on the homepage; added to sitemap and footer | `app/(site)/faq/page.tsx` |
| 9 | Testimonials management in admin | Admin can edit, hide and order testimonials | Testimonials were only editable in a JSON file | **NOT IMPLEMENTED → FIXED**: database table, admin page, import of the existing testimonials (no duplicates), publish/hide; the site falls back to the original testimonials until imported | `db/schema.sql`, `app/admin/(panel)/testimonials`, `lib/server/content-store.ts` |
| 10 | Rescheduling in admin | Staff can move a consultation | Status changes only | **NOT IMPLEMENTED → FIXED**: Reschedule action with slot locking, rejects past or off-grid times, writes an audit note, emails the customer | `app/api/admin/action/route.ts`, `bookings/page.tsx` |
| 11 | Lint command | `npm run lint` works | The `next lint` command was removed in Next 16 and ESLint wasn't installed | **NOT IMPLEMENTED → FIXED**: ESLint 9 + `eslint-config-next`; 6 React-hooks errors fixed (state now adjusted during render instead of in effects) | `eslint.config.mjs`, `Header.tsx`, `BookingEngine.tsx`, `PlaceSearch.tsx`, `prices-client.tsx`, `cart.tsx` |
| 12 | Garbled characters in catalogue text | ₹, apostrophes | The original-site import shows "advance of ?12,000", "Kashi?Rudraksha", "Shiva?s" | **NOT IMPLEMENTED → FIXED**: unambiguous cases repaired at display time; source data untouched; real question marks kept | `lib/content.ts` |
| 13 | Product meta titles/descriptions | Unique on every page | 2 pairs of different products share a name; 36 product pages (5 groups) shared boilerplate descriptions | **PARTIAL → FIXED**: SKU added for same-name items, descriptions lead with the product name. Duplicate titles 2 → 0, duplicate descriptions 5 groups → 0 | `app/(site)/shop/[slug]/page.tsx` |
| 14 | Touch targets on mobile | At least 40 px | Breadcrumb links (~16 px tall), testimonial dots (24 px), add-to-cart (36 px) | **PARTIAL → FIXED**: all now 40 px+; 0 undersized targets across 72 mobile/tablet page views | `primitives.tsx`, `TestimonialShowcase.tsx`, `AddToCartButton.tsx` |
| 15 | Text contrast | WCAG AA | Strike-through prices at 85% opacity failed AA (Lighthouse course page 96) | **PARTIAL → FIXED**: Lighthouse accessibility 100 on all 8 pages | `lib/prices-client.tsx` + others |
| 16 | Admin WhatsApp links to customers | Open the correct chat | 10-digit Indian numbers were sent without 91, so wa.me opened the wrong number | **PARTIAL → FIXED** | `lib/format.ts`, admin bookings/customers |
| 17 | Keyboard focus | Visible everywhere | Some custom controls had no visible ring | **PARTIAL → FIXED**: global terracotta `:focus-visible` ring | `globals.css` |
| 18 | Unused dependencies | None | 3 `@fontsource` packages unused (fonts are self-hosted from `app/fonts`) | **FAIL → FIXED**: removed | `package.json` |
| 19 | Heading order on `/faq` | No skipped levels | h1 → h3 | **FIXED** (added h2) | `faq/page.tsx` |
| 20 | Membership page | Appears when a plan is published | Cached 404 could persist after publishing (found in the previous round) | **FIXED** | `membership/page.tsx` |
| — | Services management | Edit service content in admin | Prices editable; descriptions are still in `data/live/services.json` | **PARTIAL (kept)** — needs a client decision on who edits service copy | — |
| — | Safari | Tested | WebKit download blocked in this sandbox | **PARTIAL (kept)** — manual check needed | — |

Everything not listed above passed on the first check. Details are in sections D–G.

## C. Files changed (this pass)

| File | Why |
|---|---|
| `app/api/bookings/route.ts` | Atomic slot booking (advisory lock + transaction) |
| `app/api/admin/action/route.ts` | `reschedule`, `testimonial`, `testimonialDelete`, `testimonialImport` actions with permissions and audit logging |
| `app/admin/(panel)/testimonials/page.tsx` (new), `components/admin/AdminForms.tsx`, `AdminNav.tsx` | Testimonials module |
| `app/admin/(panel)/bookings/page.tsx`, `customers/page.tsx`, `lib/format.ts` | Reschedule button; correct WhatsApp numbers |
| `app/(site)/faq/page.tsx` (new), `app/sitemap.ts`, `Footer.tsx`, `app/(site)/page.tsx` | FAQ page; schema no longer duplicated |
| `lib/server/content-store.ts`, `app/(site)/about/page.tsx`, `page.tsx` | Testimonials read from admin (with fallback) |
| `components/motion/MotionRoot.tsx`, `app/globals.css` | Reveals hand control back to CSS; refresh on height change; reliable bottom-of-page reveal; button lift; focus rings |
| `lib/content.ts` | Repairs garbled characters at display time |
| `app/(site)/shop/[slug]/page.tsx` | Unique meta title/description |
| `lib/server/notify.ts`, `lib/server/pdf.ts`, `lib/server/reports.ts` | Light theme in emails and PDFs; missing-glyph stand-ins |
| `components/ui/primitives.tsx`, `TestimonialShowcase.tsx`, `AddToCartButton.tsx` | Touch targets |
| `Header.tsx`, `BookingEngine.tsx`, `PlaceSearch.tsx`, `lib/prices-client.tsx`, `lib/cart.tsx` | Lint fixes (React hooks) |
| `eslint.config.mjs` (new), `package.json`, `postcss.config.mjs` | Working lint; unused packages removed |
| `db/schema.sql` | `testimonials` table (additive, safe to run on existing data) |
| `scripts/e2e-audit.py` (new), `scripts/smoke-test-v2.mjs` | Repeatable browser audit; concurrency, reschedule and testimonial tests |

## D. Animation report
Every row was measured in Chromium by reading computed styles before and after the interaction (`scripts/e2e-audit.py`, results in `docs/screenshots/audit/e2e-results.json`).

| Section | Animation | File | Test performed | Result |
|---|---|---|---|---|
| Hero | Headline words stagger in | `SplitText.tsx`, `globals.css` | First-word vs last-word opacity at load, then at 2.6 s | PASS (0 → 1, staggered) |
| Hero | Portrait arch mask + scale settle | `page.tsx`, `globals.css` | `clip-path` / `transform` at load vs after | PASS |
| Hero | Mandala slow rotation | `Mandala.tsx` | `transform` sampled 3 s apart | PASS |
| Hero | Trust icons pop in | `page.tsx` | Opacity over time | PASS |
| Hero | CTA hover lift + arrow | `globals.css` | `transform` before/after hover | **FIXED → PASS** |
| Global | Scroll-progress bar | `ScrollProgress.tsx` | `scaleX` before/after scrolling | PASS |
| Global | Smooth anchor scrolling | `globals.css` | `scroll-behavior` | PASS |
| Global | Reveals / staggered cards | `MotionRoot.tsx` | Elements still hidden after scrolling, 108 page views | PASS (0 hidden) |
| Global | Image mask reveal | `MotionRoot.tsx` | `clip-path` start/end | PASS |
| Global | Parallax (desktop only) | `MotionRoot.tsx` | `transform` changes with scroll; none on touch | PASS / PASS |
| Global | Page transitions | `template.tsx` | Client navigation to /contact | PASS |
| Header | Sticky + elevation on scroll | `Header.tsx` | `box-shadow` before/after, `top` = 0 | PASS |
| Header | Active-page indicator | `Header.tsx` | Indicator present on the current link | PASS |
| Header | Dropdown fade/slide | `Header.tsx` | Opacity mid-animation vs end | PASS |
| Header | Mobile drawer + animated icon | `Header.tsx` | Drawer `transform` at 90 ms vs 790 ms | PASS |
| About | Portrait mask + pull-quote reveal | `about/page.tsx` | `clip-path` / opacity before and after scroll | PASS |
| Services | Card lift, zoom 1.05, border, shadow, arrow | `page.tsx`, `MotionRoot.tsx` | `translate`, `scale`, border, shadow on hover | **FIXED → PASS** |
| Booking | Option selection + price change | `ConsultationSelector.tsx` | Price for audio-15-standard / audio-15-urgent / video-30-urgent | PASS (₹2,100 / ₹4,200 / ₹10,200 — matches the existing price table) |
| Booking | Progress, step transitions, validation | `BookingEngine.tsx` | Step 1→2→3, blocked without a slot, birth details required, Back keeps the slot | PASS |
| Process | Timeline line + step activation | `BookingSteps.tsx` | Line `transform` and lit steps change on scroll; vertical on mobile | PASS |
| Rishikesh | Ornament draw, mask, parallax | `Ornament.tsx`, `page.tsx` | Stroke offset, clip-path, transform | PASS |
| Testimonials | Arrow keys, drag (desktop), swipe (mobile), dots | `TestimonialShowcase.tsx` | Slide content changes after ArrowRight / drag / touch swipe; 5 dots | PASS |
| Academy/Store | Card lift, image zoom/cross-fade, gallery | `Cards.tsx`, `shop/[slug]` | Hover styles; gallery image changes on thumbnail click | **FIXED → PASS** |
| FAQ | Height animation, chevron rotation | `Faq.tsx` | Height 0 → 76 px (mid) → 97 px; `rotate` changes | PASS (no layout jump) |
| Footer | Column reveal + link underline | `Footer.tsx`, `globals.css` | Opacity of all columns at page end; `background-size` 0 → 100% | **FIXED → PASS** |
| Accessibility | Reduced motion | `globals.css`, `MotionRoot.tsx` | Hidden elements on load = 0; mandala animation `none`; `scroll-behavior` auto | PASS |

## E. Functional report

| Area | Result |
|---|---|
| **Booking** | Prices match the configured price table (e.g. ₹2,100 audio-15 standard, ₹4,200 audio-15 urgent, ₹10,200 video-30 urgent). Slots come from `/api/slots` (6 next slots on the homepage selector, 18 on the chosen date in the booking engine). Standard = 7–15 days and urgent = 24 h windows are enforced on the server. The visitor's local time is shown next to IST. Validation works on the client and the server. Duplicate bookings: 3 simultaneous requests → 1 booking (**fixed**). Admin rescheduling: **new**. |
| **Payments (mock Razorpay; no real money)** | Order creation; HMAC signature check (forged signature rejected); repeated verification is idempotent (no double processing); webhook; refunds; closing or failing the payment window shows "Retry payment"; bookings are saved even when Razorpay is down. 43 + 77 automated checks pass. |
| **Forms** | Contact/enquiry: validation, honeypot, rate limit (6 per 10 min), saved to the database, loading/success/error states. Service and pooja requests, checkout, free Kundli PDF, paid report and membership flows are covered by the smoke tests. |
| **WhatsApp** | Every public button uses `wa.me/916398754093` with a pre-filled message (product, course and order pages have context-specific text). Admin links to customers now include the country code (**fixed**). |
| **Admin modules** | Authentication + roles + audit log ✔︎; overview dashboard (live database figures, no static numbers) ✔︎; consultations ✔︎ (+ reschedule); customers/CRM ✔︎; appointments ✔︎; payments & refunds ✔︎; pooja/vastu/diksha bookings ✔︎; products & inventory ✔︎; pricing & currencies ✔︎; courses & students, lessons, certificates ✔︎; memberships ✔︎; Kundli reports ✔︎; coupons & referrals ✔︎; website content ✔︎; testimonials ✔︎ (**new**); analytics ✔︎; staff & permissions ✔︎. **Partial:** service descriptions are edited in data files, not in admin. Birth details are only visible to staff with the Bookings permission. |
| **Internal pages** | All 18 required pages return 200, have exactly one H1, a canonical tag, no broken images, no overflow and no console errors. |

## F. Responsive report

108 page views (18 pages × 6 viewports), scrolled top to bottom with animation on:

| Viewport | Pages | Overflow | Hidden content | Broken images | Console errors | Small touch targets |
|---|---|---|---|---|---|---|
| 1440 × 900 | 18 | 0 | 0 | 0 | 0 | — |
| 1366 × 768 | 18 | 0 | 0 | 0 | 0 | — |
| 768 × 1024 | 18 | 0 | 0 | 0 | 0 | 0 |
| 390 × 844 | 18 | 0 | 0 | 0 | 0 | 0 (fixed) |
| 375 × 812 | 18 | 0 | 0 | 0 | 0 | 0 (fixed) |
| 360 × 800 | 18 | 0 | 0 | 0 | 0 | 0 (fixed) |

Google Analytics is blocked on purpose during tests (the sandbox has no internet), so its failed request is excluded from "console errors". Mobile layouts are genuinely mobile: there's a drawer menu, a sticky book bar, a vertical booking timeline, single-column trust points, and no parallax or hover movement.

## G. SEO and performance report

**SEO crawl (179 sitemap URLs + 180 unique internal links):**
- 0 non-200 pages and 0 broken links.
- Every page has exactly one H1, a correct canonical, a meta description, and the og:title, og:description and og:image tags.
- No noindex tags and no images without alt text.
- No rating schema and none of the unverified claims ("12+ years", "200,000", "10,000+", student counts).
- 0 duplicate titles and 0 duplicate descriptions (**fixed**).
- `robots.txt` blocks `/admin`, `/cart`, `/checkout`, `/account`, `/order-confirmation` and `/api/`.
- Structured data: Organization, Person, Service, Product, Course, BreadcrumbList, and FAQPage (on `/faq` only).

**Lighthouse (mobile, simulated slow 4G):**

| Page | Perf | A11y | Best pr. | SEO | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|
| Home | 79 | 100 | 96* | 100 | 4.3 s | 0.002 | 260 ms |
| About | 86 | 100 | 96* | 100 | 4.1 s | 0.002 | 120 ms |
| Booking | 95 | 100 | 96* | 100 | 2.9 s | 0.002 | 90 ms |
| Astrology service | 87 | 100 | 96* | 100 | 3.8 s | 0 | 150 ms |
| Store | 78 | 100 | 96* | 100 | 4.6 s | 0 | 280 ms |
| Product | 88 | 100 | 96* | 100 | 3.8 s | 0.002 | 110 ms |
| Course | 88 | 100 (was 96) | 96* | 100 | 3.7 s | 0.002 | 150 ms |
| FAQ | 87 | 100 | 96* | 100 | 4.1 s | 0.002 | 40 ms |
| Home (desktop) | 99 | 100 | 96* | 100 | 0.9 s | 0 | 10 ms |

\* The only best-practices failure is Google Analytics failing to load in the sandbox (no internet access); it should pass on Vercel.

Other checks:
- Images use `next/image` (AVIF/WebP, lazy below the fold, `priority` on the hero).
- Fonts are self-hosted with `next/font`.
- The largest JavaScript chunk is 97 KB gzipped.
- **Open:** mobile LCP on the home and store pages is about 4.3–4.6 s under slow-4G throttling (target 2.5 s); desktop is 0.9 s. The LCP element is the hero headline and image. Next step: serve the logo as SVG and pre-size the hero portrait — needs the client's vector logo.

## H. Remaining manual actions

1. **Vercel environment variables:**
   - `DATABASE_URL`
   - `ADMIN_PASSWORD`
   - `ADMIN_SESSION_SECRET`
   - `CUSTOMER_SESSION_SECRET`
   - `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`
   - `RESEND_API_KEY`, `NOTIFY_FROM`

   Then run `npm run db:migrate` once. It only adds tables (including `testimonials`) and touches no existing data.
2. **Live payment test:** run one Razorpay **test-mode** booking on the preview (card 4111 1111 1111 1111). Check the confirmation email, the webhook, and an admin refund.
3. **Safari:** check the preview on a real iPhone and in Safari on a Mac, especially the hero arch mask and the testimonial swipe.
4. **Client approvals:**
   - consent for each named testimonial (then click "Import" in Admin → Testimonials)
   - the hidden numeric claims
   - gemstone certification labels
   - real social media URLs
   - "Guruji" wording in the service data
   - whether service descriptions should become editable in admin
5. **Vector logo (SVG):** needed to improve mobile LCP.
6. **Duplicate catalogue items:** "Rudra Kundalini Mala" and "2 Mukhi Japa Rudraksha Mala" each exist twice with different prices and SKUs. Confirm whether both are real.

## I. Screenshots
In `docs/screenshots/audit/`:
- desktop full homepage and mobile full homepage
- desktop and mobile hero
- About section and service cards
- booking section (desktop and mobile) and the booking engine at step 4
- Academy, Store and footer
- mobile menu
- admin dashboard and admin testimonials

The admin screenshots show local test data only.

## Re-running the checks
```
npm run lint && npm run typecheck && npm run build
node scripts/smoke-test.mjs          # 43 checks
node scripts/smoke-test-v2.mjs       # 77 checks
npm run test:kundli
BASE_URL=http://localhost:3100 python3 scripts/e2e-audit.py docs/screenshots/audit
```
