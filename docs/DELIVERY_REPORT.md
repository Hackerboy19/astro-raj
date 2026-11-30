# Astro Raj — Premium Website Redesign · Delivery Report

Repository: `Hackerboy19/astro-raj` · Prepared 30 Nov 2026

---

## 1. Existing architecture audit

The original source code was **not available**. The GitHub repository was empty, so the live site at astroraj.org was audited from the outside instead.

| Area | Finding on the live site |
| --- | --- |
| Frontend | Next.js App Router built with Turbopack; React Server Components; Next image optimisation; Cinzel + Geist fonts; saffron/white theme |
| Content storage | No CMS or API. Products and courses were embedded in the server-rendered page payload. Services, the consultation pricing matrix, navigation and site settings were hard-coded in client JavaScript bundles. `/api/*` endpoints returned 404 |
| Booking | Client-side "Consultation Booking Engine": audio/video × 15/30 min × normal/urgent pricing matrix, online or offline (`?service=…&mode=…`) |
| Commerce | Cart in `localStorage` (`astroraj_cart`), `/checkout`, Razorpay (UPI, cards, net banking, wallets) |
| Admin | `/admin` portal (blocked in robots.txt); its implementation and database were not reachable |
| SEO | 177 URLs in sitemap.xml, canonical tags, one JSON-LD block, robots.txt disallowing `/admin`, `/cart`, `/checkout` and `/order-confirmation` |
| Analytics | GA4 `G-Y1SNGX3FBX` |

**What this means:** the previous backend, including its database of past bookings, orders and customers, could not be reused or migrated. The new build re-implements every journey on a documented stack and imports **all public content verbatim**.

**Content import.** `scripts/sync-live.mjs` ran on GitHub Actions and wrote the following into `data/live/` and `public/images/`:
- 23 services, 130 products, 6 courses and 6 service categories
- 8 consultation price tiers and 4 consultation packages
- 8 FAQs and 5 testimonials
- site settings, navigation, policy pages, the full sitemap URL list, and 199 images (logo, Guruji's portraits, ashram, real product photos, course covers)

The script resolves the server-rendered text references so no description is lost, and it refuses to overwrite good data with a partial import.

## 2. Implemented page checklist

All pages are responsive at desktop (1440px), tablet and mobile (390px).

| # | Page | URL(s) | Status |
| --- | --- | --- | --- |
| 1 | Homepage (13 sections from the brief) | `/` | ✅ |
| 2 | Services discovery + 6 category pages + 23 service pages | `/services`, `/services/[slug]` (29 URLs) | ✅ |
| 3 | Consultation booking engine (6 steps + confirmation) | `/book-consultation` (query parameters preserved) | ✅ |
| 4 | Kundli & birth chart (chart engine + D1/D9 + dasha) | `/kundli` | ✅ |
| 5 | Pooja & spiritual services (Sankalp/Gotra booking) | `/services/online-puja`, `/services/mantra-diksha` + 11 detail pages | ✅ |
| 6 | Gemstones & spiritual store (filters, gallery, cart, checkout) | `/shop`, `/shop/[slug]` (130), `/cart`, `/checkout`, `/order-confirmation` | ✅ |
| 7 | Astro Raj Academy (catalogue, syllabus, enrolment) | `/courses`, `/courses/[slug]` (6) | ✅ (see §8 for the LMS scope) |
| 8 | Admin dashboard (11 modules) | `/admin/*` | ✅ (see §8) |
| — | About, Contact (form + map), 4 policy pages, 404 | `/about`, `/contact`, `/privacy-policy`, `/terms-and-conditions`, `/refund-policy`, `/disclaimer` | ✅ |

The design direction is **Premium Cosmic**: midnight navy, champagne gold and warm ivory editorial sections, set in Cormorant Garamond, Cinzel and Manrope (all self-hosted). The two sample images were used **for style only**. None of their brand names, figures or astrologer profiles were copied.

## 3. Desktop and mobile screenshots

See [`docs/screenshots/`](screenshots/):
- Desktop: home, Pooja category, shop, product, product details, course, about, Kundli result, booking
- Mobile: home, menu, shop, contact, Kundli, booking review
- Admin: overview, orders, inventory

## 4. Animation implementation report

| Brief item | Implementation |
| --- | --- |
| Cinematic hero image reveal | CSS keyframes: halo and mandala bloom, Guruji's portrait unmasks with `clip-path`, then floats (`HeroVisual.tsx`) |
| Animated headline entrances | Word-by-word masked rise with CSS stagger; text stays real for SEO (`SplitHeadline.tsx`) |
| Subtle cosmic starfield | Canvas starfield that twinkles and drifts. Starts when the browser is idle, pauses off-screen and in background tabs, uses fewer stars on mobile (`Starfield.tsx`) |
| Rotating sacred geometry | Original SVG mandala rotating on the GPU via CSS (`SacredGeometry.tsx`) |
| Planetary orbital motion | Nine-graha 3D-tilted orbits in CSS; hidden on phones for performance (`Orbits.tsx`) |
| Scroll-triggered reveals | GSAP ScrollTrigger batch reveals via `data-reveal` (`MotionRoot.tsx`) |
| Parallax image movement | GSAP scrubbed `data-parallax`, desktop and fine pointer only |
| Premium service card transitions | Image zoom, gradient lift and description expand on hover/focus |
| Smooth navigation transitions | Framer Motion mega menu, active-link dot (`layoutId`), header blur on scroll |
| Magnetic CTA buttons | Framer Motion springs; mouse only (`MagneticButton.tsx`) |
| Animated booking steps | Gold progress line drawn on scroll with steps lighting up (`BookingSteps.tsx`); booking engine step transitions with `AnimatePresence` |
| Kundli chart reveal | GSAP stroke draw-on of the chart frame, then signs and grahas pop in (`NorthIndianChart.tsx`) |
| Premium product hover effects | Swap to the second photo, scale, gold glow; cursor-follow zoom in the gallery |
| Animated statistics | GSAP count-up on scroll (`data-count`) |
| Smooth mobile menu | Spring slide-in panel with staggered items and an accordion for Services |
| Elegant footer reveal | Staggered scroll reveal plus a rotating mandala |

**Accessibility and performance.** Everything is disabled under `prefers-reduced-motion`. Above-the-fold motion is pure CSS, so it never delays first paint. Parallax and orbits are skipped on touch devices.

## 5. Backend integration report

**Database.** PostgreSQL, defined in `db/schema.sql`. Tables:
- `customers`
- `consultation_bookings`
- `service_bookings`
- `orders`
- `enrolments`
- `payments`
- `enquiries`
- `coupons`
- `product_overrides`
- `admin_audit`

**API routes**

| Route | Purpose |
| --- | --- |
| `POST /api/bookings` | Consultation booking. Zod validation, price taken from the published matrix on the server, booking window enforced (normal 7–15 days, urgent within 24 h, 9 AM–8 PM IST), double-booking guard, Razorpay order |
| `GET /api/slots` | Availability (holds slots for unpaid bookings for 20 minutes) |
| `POST /api/service-bookings` | Pooja / Vastu / Diksha requests with Gotra, Sankalp names and site details |
| `POST /api/orders` (`?quote=1`) | Cart priced on the server from the catalogue plus admin overrides, coupons, stock checks, India vs international shipping rules |
| `POST /api/payments/verify` | Razorpay signature check (HMAC-SHA256, timing-safe); idempotent; checks the payment belongs to that booking or order |
| `POST /api/payments/webhook` | `payment.captured`, `payment.failed`, `refund.processed`; signature-verified |
| `POST /api/enquiries` | Contact form with a honeypot field |
| `GET /api/geocode` | Birthplace search via Open-Meteo, cached |
| `/api/admin/*` | Login, logout and actions; role-checked and audit-logged |

**Notifications.** Customer and admin emails via Resend. Birth details are never included in emails.

**Resilience.** If Razorpay is unreachable, the booking or order is kept as a request, flagged for the team, and the customer is told a payment link will follow.

**Security**
- Server-side pricing
- Zod validation on every input
- Rate limiting
- Signed `httpOnly` `SameSite=Strict` admin session
- Owner and staff roles (refunds, pricing and coupons are owner-only)
- Admin audit log
- `noindex` on admin
- Security headers
- No secrets in client code
- Kundli charts are calculated **in the browser**, so birth details are only sent when the customer books

**Kundli engine** (`lib/kundli/engine.ts`): astronomy-engine for planetary positions, Lahiri ayanamsa, mean nodes, whole-sign houses, D9 Navamsa and the Vimshottari dasha sequence. It is clearly labelled as *automated calculation*, separate from Guruji's interpretation.

**Test results**
- `npm run test:kundli`: all checks pass. The ascendant matches the Sun at geometric sunrise to **< 0.01°** in Rishikesh, London and Sydney at the equinox and both solstices. Ayanamsa and time-zone conversions (including DST) are correct.
- `scripts/smoke-test.mjs`: **43/43 pass** against PostgreSQL and a mock Razorpay. Covers booking, slots, double booking, forged and valid signatures, idempotency, offline requests, pooja bookings, enquiries, admin auth and roles, tampered cookies, coupons, course enrolment, international orders, price overrides, partial and over-refunds, webhooks, and all 11 admin pages.

## 6. SEO preservation report

- **177 of 177** URLs from the previous sitemap are in the new sitemap and return **200**. No URL changed, so no redirects are needed.
- `robots.txt` keeps the same rules and also blocks `/api/`.
- Every page has a unique title, meta description, canonical URL and Open Graph image, with one H1 per page.
- **Structured data:**
  - `Organization` + `LocalBusiness`, `Person`, `WebSite` (sitewide)
  - `Service` (service pages)
  - `Product` + `Offer` (130 products)
  - `Course` (6 courses)
  - `FAQPage`
  - `BreadcrumbList`
- **Images:** next/image with AVIF/WebP, responsive sizes and lazy loading; meaningful `alt` text.
- Lighthouse **SEO 100** on all audited pages.

## 7. Performance test results

Lighthouse 12 run against a local production build. Mobile uses simulated slow 4G and a throttled CPU, with the analytics script blocked.

| Page | Performance (mobile) | Accessibility | Best practices | SEO | LCP | CLS |
| --- | --- | --- | --- | --- | --- | --- |
| Home | 77–81 (desktop **98**, LCP 1.0 s) | 100 | 100 | 100 | 3.8–4.3 s | 0 |
| Product | 92 | 100 | 100 | 100 | 3.2 s | 0 |
| Course | 88 | 100 | 100 | 100 | 3.8 s | 0 |
| Service | 87 | 100 | 100 | 100 | 4.0 s | 0 |
| Booking | 87 | 100 | 100 | 100 | 3.9 s | 0 |
| Kundli | 86 | 100 | 100 | 100 | 4.0 s | 0 |
| About | 86–88 | 100 | 100 | 100 | 3.6–3.9 s | 0 |
| Shop | 82 | 100 | 100 | 100 | 4.0 s | 0 |

Vercel's edge CDN and its warmed image cache should improve these figures in production.

## 8. Remaining issues and decisions for the owner

1. **Old data.** Past bookings, orders, customers and admin data from the previous system could not be accessed. Export them from the old host if they need to be kept.
2. **Live payments and emails were not exercised.** The sandbox blocked outbound calls. Signature, webhook and refund logic were tested against a mock. Run `scripts/smoke-test.mjs` on staging with Razorpay **test** keys, and send a real test email through Resend, before launch.
3. **Pooja, Vastu and Diksha are request-based.** Their published "starting from" prices differ from the consultation matrix, so they go to the team for muhurat and final dakshina instead of instant checkout. Owners can mark them paid or set amounts in the admin. Please confirm whether fixed-price pujas should take instant payment.
4. **Shipping fees** were never published. India defaults to ₹0 via `DOMESTIC_SHIPPING_INR`, and international physical orders are accepted as quote requests.
5. **International payments.** Prices are charged in INR. Enable international cards in the Razorpay dashboard. No currency conversion is shown, to avoid unverified exchange rates.
6. **Course marketing text** is shown exactly as published: enrolment counts, ratings, and "Starting Next Monday • Limited 15 Seats". Please confirm these are current.
7. **Social links** in the old settings (facebook.com/astroraj, etc.) are not displayed because they were unverified. Provide the real profile URLs.
8. **Academy LMS** (video lessons, student login, progress tracking, automatic certificates) is not built. Paid enrolments are recorded and visible in the admin, and access is delivered by the Academy team. This is the recommended next phase.
9. **Kundli report history and paid PDF delivery** need customer accounts. Today the chart can be printed or saved as a PDF, and Guruji's paid interpretation is booked through the consultation engine.
10. **Admin modules not yet built:**
    - membership management
    - in-dashboard marketing analytics (GA4 is connected)
    - a CMS for page copy and a media library (content is in `data/live/*.json` and changes need a code edit)
    - per-user staff accounts (there are two passwords: owner and staff)
11. **WhatsApp automation** needs the WhatsApp Business API. Click-to-chat links are used throughout for now.
12. The **design blueprint PDF** was never provided. The design follows the brief, the two sample images and the brand palette.
13. The **"Admin Portal" link** was removed from the public footer for security. `/admin` still works.
14. **Rate limiting** is in-memory per server instance. Use a shared store such as Upstash for strict limits.

## 9. Production deployment instructions

1. **Create the database.** In Vercel → Storage → create a **Neon Postgres** database. `DATABASE_URL` is injected automatically. Alternatively, use Supabase.
2. **Import the project.** Vercel → New Project → import `Hackerboy19/astro-raj`. Next.js is detected automatically.
3. **Add environment variables** from `.env.example`. At minimum:
   - `DATABASE_URL`
   - `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`
   - `ADMIN_PASSWORD`, `STAFF_PASSWORD`, `ADMIN_SESSION_SECRET` (generate with `openssl rand -base64 48`)
   - `RESEND_API_KEY`, `NOTIFY_FROM`
   - `NEXT_PUBLIC_SITE_URL`
4. **Create the tables.** Run `DATABASE_URL=… npm run db:migrate` once (or paste `db/schema.sql` into the Neon SQL editor).
5. **Set up Razorpay.** Add the webhook `https://<domain>/api/payments/webhook` with events `payment.captured`, `payment.failed` and `refund.processed`, and the webhook secret. Enable international payments if needed.
6. **Verify the sending domain in Resend** (DNS records) and set `NOTIFY_FROM`.
7. **Test on staging.** Deploy a preview with Razorpay **test** keys and a staging database, then run:
   ```bash
   BASE_URL=https://<preview>.vercel.app RAZORPAY_KEY_SECRET=<test secret> ADMIN_PASSWORD=… STAFF_PASSWORD=… RAZORPAY_WEBHOOK_SECRET=… node scripts/smoke-test.mjs
   ```
   Then make one real test payment on the preview and confirm it appears in `/admin`.
8. **Switch the domain.** Vercel → Domains → add `astroraj.org` and `www.astroraj.org`, then update DNS as Vercel instructs. URLs are identical, so no redirects are needed. Keep the old hosting available until you've verified the new site.
9. **After launch:**
   - Resubmit `https://astroraj.org/sitemap.xml` in Google Search Console.
   - Check GA4 real-time.
   - Make one live ₹-value booking and refund it from `/admin/payments`.
   - **Do not** run the content-sync workflow against the new domain. It only works against the old site, and its safety guard will refuse.
