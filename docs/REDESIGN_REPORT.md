# Astro Raj — Light Vedic Redesign: Audit, Implementation & Handover

Status: **development preview** (astro-raj.vercel.app), not approved for production. Nothing in this work touches astroraj.org.
Date: 30 Nov 2026

---

## 1. Repository audit (before changes)

| Area | Finding |
|---|---|
| Framework | Next.js 16 App Router, React 19, TypeScript, Tailwind 4 (`@theme` tokens in `app/globals.css`) |
| Routing | `app/(site)` public pages · `app/admin/(panel)` admin · `app/api/*` route handlers. 178 sitemap URLs, all carried over from the original site |
| Components | `components/{layout,home,cards,booking,shop,kundli,revenue,admin,ui,motion}` |
| Data | Live-site content in `data/live/*.json` (services, products, courses, pricing, FAQs, testimonials, settings) |
| Backend | PostgreSQL (`db/schema.sql`, additive migrations), Zod validation on every API |
| Payments | Razorpay orders + HMAC signature verification + webhook + refunds; secrets server-side only |
| Booking | Real slot engine (`/api/slots`), double-booking guard, normal 7–15 day / urgent 24 h windows, offline requests, Razorpay-outage fallback |
| Admin | Owner/manager/staff roles with per-module permissions, audit log on every action |
| Animation | GSAP + ScrollTrigger and Framer Motion already installed — no new dependencies added |
| SEO | Per-page metadata, canonicals, JSON-LD (Organization/Person, Service, Product, Course, Breadcrumb, FAQ), sitemap, robots |

**Working before the redesign:** booking + payment, pooja requests, shop/cart/checkout, course purchase + enrolment, Kundli calculator, contact form, admin, pricing editor, reports, memberships, academy, referrals. 43 + 63 automated backend checks pass.

### Gap analysis against the client's feedback

| Client requirement | Previous state | Action |
|---|---|---|
| Light, warm, traditional theme | Dark navy/cosmic | Replaced design tokens with the approved palette |
| One astrologer, not a marketplace | Mostly personal already, but copy said “Guruji”, cosmic visuals dominated | Rajat Thakur named in every CTA and section; no directory/listing patterns exist |
| Clear structure | Nav from old site (Home, About Guruji, Services, Kundli, Courses, Shop, Contact) | New nav per brief; homepage rebuilt in the brief's 13-section order |
| No zodiac wheels / stars / glow | Starfield, orbits, zodiac wheel, sacred geometry | All removed (components deleted) |
| No unverified claims | Experience/consultation/Kundli counts, course ratings/student counts, “starting next Monday · 15 seats”, “verified” badges, AggregateRating schema | Hidden/removed; listed in §6 for client verification |

---

## 2. Design system

Tokens live in `app/globals.css` (`@theme`). Brand palette:

| Token | Hex | Use |
|---|---|---|
| `cream` | #FAF7F0 | page background |
| `sand` | #F3EBDD | alternate sections, footer |
| `card` | #FFFDF9 | cards |
| `brown` | #38291F | primary text |
| `muted` | #6F5F51 | secondary text (darkened from #78685A to pass WCAG AA on sandstone) |
| `terracotta` | #A95732 | primary CTA |
| `saffron` | #B57B35 | secondary accent |
| `antique` | #8B713E | heritage accent |
| `olive` | #68734F | natural accent (check marks) |
| `line` | #E6DCCB | borders |

Legacy semantic names (`midnight`, `cosmic`, `ivory`, `lavender`, `gold`) are kept as aliases of the new palette so every page — including admin, checkout and account — re-themed from one file. Accent text uses #9C4F2D (a slightly deeper terracotta) so small eyebrow text passes AA on sandstone.

Typography: Cormorant Garamond (headings) + Manrope (body), with Noto Serif/Sans Devanagari fallbacks for Hindi product names. Logo switched to the existing saffron version.

Motion: CSS fade/rise on the hero only; gentle scroll reveals and image mask reveals elsewhere; hover lift on cards; smooth accordion and mobile drawer. Nothing rotates or loops; all motion is disabled under `prefers-reduced-motion`.

---

## 3. Information architecture

**Main navigation:** Home · About Rajat Thakur · Consultations · Vedic Services ▾ · Astro Raj Academy · Sacred Store · Contact · **Book Consultation** (terracotta button; reads “Book Consultation with Rajat Thakur” on wide screens and in the mobile menu).

Vedic Services dropdown: Astrology & Kundli Consultation · Vastu Consultation · Pooja & Havans · Mantra Diksha & Sadhana · Ayurveda Consultation.

The desktop nav appears from 1280 px; below that a slide-in menu is used. A sticky “Book with Rajat Thakur” bar with WhatsApp appears on mobile.

**URLs:** unchanged. Only labels changed, so no redirects were needed. `/kundli` and `/reports` stay reachable from the footer and from consultation pages.

**Homepage order (as specified):**
1. Header
2. Hero (portrait right, CTAs “Book a Consultation” / “Know Rajat Thakur”, 4 factual trust points)
3. Meet Rajat Thakur
4. How Astrologer Rajat Thakur can guide you (6 service cards)
5. Book a one-to-one session (audio/video · 15/30 min · standard/urgent · current approved prices · real next slots)
6. How booking works (5 steps)
7. Rishikesh & Shri Vidya tradition
8. Client experiences
9. Academy
10. Sacred Store
11. FAQs (all 8 topics in the brief)
12. Final CTA
13. Footer

---

## 4. Functional QA (local production build + PostgreSQL + mock Razorpay)

| Check | Result |
|---|---|
| `scripts/smoke-test.mjs`: booking, slots, validation, duplicate prevention, payment verification (forged signature rejected, idempotent), offline and pooja requests, enquiries, admin auth/roles, coupons, orders, enrolment, refunds, webhook, admin pages | **43 / 43** |
| `scripts/smoke-test-v2.mjs`: currency pricing, admin price edits, free Kundli PDF, expert report order → pay → upload → deliver → secure download, memberships, staff users and permissions, CMS, lessons/progress/certificates, referrals | **63 / 63** |
| `npm run test:kundli` | all pass |
| SEO crawl of all 178 sitemap URLs: HTTP 200, exactly one H1, canonical, meta description, every `<img>` has alt, no rating schema | **0 issues** |
| TypeScript / production build | clean |

### Lighthouse (mobile, simulated slow 4G, local server)

| Page | Perf | A11y | Best practices | SEO | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|
| Home | 78 | 100 | 96 | 100 | 4.2 s | 0.002 | 300 ms |
| Booking | 85 | 100 | 96 | 100 | 4.2 s | 0.002 | 70 ms |
| Astrology service | 86 | 100 | 96 | 100 | 4.2 s | 0.002 | 110 ms |
| Store | 75 | 100 | 96 | 100 | 4.7 s | 0 | 360 ms |

LCP under throttling is the logo/hero image. On Vercel's CDN with image caching it will be lower, but treat it as the main performance item still open.

Screenshots of the key pages are in `docs/screenshots/light-redesign/`:
- desktop 1440: home, about, booking, astrology, pooja, store, product, academy, course, Kundli
- mobile 390: home, booking, contact

The previous dark design is in `docs/screenshots/` (before).

---

## 5. What changed (files)

- `app/globals.css`: new token system, buttons, cards, inputs, light backgrounds
- `app/(site)/page.tsx`: homepage rebuilt in the brief's order
- `app/(site)/layout.tsx`: new navigation, service menu
- `components/layout/Header.tsx`: light header, WhatsApp, prominent CTA, responsive menu
- `components/layout/Footer.tsx`: sandstone footer with the personal-practice introduction
- `lib/content.ts`: `SERVICE_NAMES` (client service naming), copy says “Rajat Thakur”
- `components/kundli/NorthIndianChart.tsx`: chart recoloured to the light palette
- Courses: ratings, student counts, batch scarcity text and AggregateRating schema removed
- About: numeric experience claims hidden pending verification
- Deleted: Starfield, Orbits, ZodiacWheel, SacredGeometry, HeroVisual, SplitHeadline, MagneticButton

Booking, payment, database and admin logic were **not** rewritten.

---

## 6. Client decisions & claims needing verification

1. **Numbers on the original site:** “12+ years”, “200,000 Kundlis analysed”, “10,000+ seekers”. These are now hidden; confirm them and they can be shown again on the About page.
2. **Course ratings, review counts and student counts** (e.g. “4.9 (342)”, “3,200 students”) and “Starting next Monday · limited 15 seats”: hidden until confirmed.
3. **Testimonials** come from the original site. Please confirm the client has consent from each person named. The “verified” tick was removed.
4. **Gemstone certification labels** (e.g. “GTL Gemological Testing Laboratory”) come from the product data. Confirm the certificates exist for each listed item.
5. **Social media links** in settings (`facebook.com/astroraj`, etc.) look generic and are not shown. Provide the real profile URLs.
6. **Lineage wording:** “Shri Vidya Diksha from Jagatguru Shankaracharya Swaroopananda Saraswati” is kept from the original site. Confirm the wording.
7. **“Guruji”:** remaining instances live in service/FAQ data copied from the original site. Decide whether these should read “Rajat Thakur”.
8. **Prices:** unchanged, from the live site (consultations from ₹2,100). Expert report and membership prices stay unpublished until set in Admin → Pricing.

## 7. Outstanding issues

- Mobile LCP ≈ 4.2 s under Lighthouse throttling (target < 2.5 s). Next step: serve the logo as SVG and pre-size the hero portrait.
- Live Razorpay and Resend email were not exercised; only test keys and a mock gateway were used. Run one real ₹1 test booking on the preview before approval.
- Admin has no editor yet for testimonials or for service descriptions. Both are still edited in `data/live/*.json`. Prices, stock, CMS text, plans, lessons and staff are editable.
- Birth particulars are visible to any staff member with the Bookings permission. If the client wants a separate “view birth details” permission, add it as a new module.
- International currencies need Razorpay international payments enabled plus prices in Admin. Until then only INR is shown.
- The rate limiter is in-memory per server instance; move it to the database or KV before high traffic.
- Customer magic-link sign-in requires `RESEND_API_KEY` and `CUSTOMER_SESSION_SECRET`. Without them the account login says it is unavailable.

## 8. Environment variables added

`SUPPORTED_CURRENCIES` (default INR), `CUSTOMER_SESSION_SECRET`. See `.env.example`.
