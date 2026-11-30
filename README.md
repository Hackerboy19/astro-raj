# Astro Raj — Premium Website

Vedic Astrology & Spiritual Guidance by Astrologer Rajat Thakur — https://astroraj.org

A from-scratch rebuild of astroraj.org (the original source code was unavailable) in the **Premium Cosmic** design direction.
Every business fact — services, prices, products, courses, testimonials, statistics, policies and photos — was imported
from the live site by `scripts/sync-live.mjs` into `data/live/` and `public/images/`, so nothing is invented.

**Stack:** Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · GSAP + ScrollTrigger · Framer Motion ·
PostgreSQL (`postgres`) · Razorpay · Resend · astronomy-engine (Kundli) · Zod

## Quick start

```bash
npm install
cp .env.example .env.local        # fill in values (site runs without them; booking/checkout need DB + Razorpay)
npm run dev                       # http://localhost:3000
```

| Script | Purpose |
| --- | --- |
| `npm run build` / `npm start` | Production build / serve |
| `npm run db:migrate` | Create/upgrade database tables (idempotent) |
| `npm run test:kundli` | Kundli engine self-checks (ascendant vs. sunrise, ayanamsa, time zones) |
| `node scripts/smoke-test.mjs` | End-to-end API test (see header of the file) |
| `node scripts/smoke-test-v2.mjs` | Pricing/currency, reports, memberships, staff roles, CMS, academy, referrals (local DB only) |
| `npm run sync:live` | Re-import content from the old site (manual GitHub Action; refuses partial imports) |

## Project map

```
app/(site)/          customer pages — every URL of the previous site is preserved
app/admin/           admin portal (login + 11 modules)
app/api/             bookings, slots, service-bookings, orders, payments (verify + webhook), enquiries, geocode, admin
components/          layout · motion · home · cards · booking · kundli · shop · admin · ui
lib/content.ts       typed access to data/live/*.json (single source of business content)
lib/kundli/engine.ts sidereal chart engine (astronomy-engine + Lahiri)
lib/server/          db, razorpay, notify, commerce, payments, rate-limit (server-only)
db/schema.sql        PostgreSQL schema
data/live/           content imported from the previous site
docs/                delivery report & screenshots
```

## Deployment

See **[docs/DELIVERY_REPORT.md §9](docs/DELIVERY_REPORT.md#9-production-deployment-instructions)**.
