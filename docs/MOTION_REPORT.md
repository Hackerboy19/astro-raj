# Astro Raj — Motion Design & Interaction Enhancement

Status: development preview only (astro-raj.vercel.app). The light Vedic palette, the single-astrologer focus, the routes, the content, booking and Razorpay are all unchanged.
Date: 1 Dec 2026

## Libraries
No new dependencies were added; the work uses what was already installed:

| Library | Used for |
|---|---|
| GSAP 3 + ScrollTrigger | Scroll reveals, staggered cards, image masks, parallax, SVG line drawing, booking-timeline progress |
| Framer Motion | Header indicator and dropdown, mobile drawer, scroll-progress bar, booking selector, price change, testimonial carousel (drag/swipe), route transitions |
| CSS | Hero entrance (so the largest image/text paints without waiting for JavaScript), hover and focus states, the FAQ accordion, paper grain, the slow mandala |

## Global motion system
`components/motion/MotionRoot.tsx` reads simple attributes in the page markup. Every animation is set up per page and cleaned up on navigation through `gsap.matchMedia` and `mm.revert()`, which also removes the scroll listener.

| Attribute | Effect | Timing |
|---|---|---|
| `data-reveal` (rise / `left` / `right` / `scale` / `fade`) | Different reveal patterns for each section | 0.9 s, staggered 90 ms |
| `data-stagger` | Children (cards, lists, FAQ items) appear one after another | 0.75 s, 60–80 ms apart |
| `SplitText` headings (`data-split`) | Words rise from clipped lines | 0.8 s, 45 ms per word |
| `data-mask` / `data-mask="side"` | Image wipe from the bottom or side, with the image easing back from 1.18× zoom | 1.4–1.8 s |
| `data-parallax` | Slow parallax that follows scroll, on desktop mouse/trackpad devices only | — |
| `data-draw` | Ornamental lines draw themselves on | 1.8 s |

Supporting pieces:
- **Scroll-progress bar** (2 px, terracotta).
- **Smooth anchor scrolling.**
- **Route transitions:** the first page a visitor lands on renders instantly (protects LCP); later navigations fade and rise in 0.5 s.
- **Paper grain:** a CSS/SVG texture with no image request.
- **Reduced motion:** with `prefers-reduced-motion`, all content is visible immediately; the mandala, parallax, masks and word reveals switch off, and anchor jumps become instant.
- **Mobile:** reveal distance drops from 28 px to 16 px, and parallax and hover lifts are off on touch devices.

## Section by section
| Section | Implemented |
|---|---|
| Header | Sticky header goes from warm ivory to a slightly raised, blurred bar on scroll. Animated active-page dot (shared Framer layout). Hover underline. Dropdown fades and slides. Hamburger lines animate. Mobile drawer slides and fades. Book Consultation stays visible. |
| Hero | Headline words rise in sequence (CSS, starts at 0.12 s). Portrait opens through an arch-shaped mask while settling from 1.12× zoom. Layered arch frame. Slow parallax on desktop. Fine Shri-Yantra-style mandala in antique gold, one turn every 6 minutes. Trust icons pop in one by one after the text. Buttons lift on hover, the arrow slides, they press in on click, and keyboard focus shows a ring. |
| Meet Rajat Thakur | Large portrait slides in with parallax and a still mandala behind it. Pull-quote. Ornamental line draws on. Heritage markers appear one by one. |
| Service cards (6) | On desktop: lift, image zoom to 1.05, background and border colour change, shadow, animated "Explore service" arrow. On touch: no hover movement, the whole card is tappable. |
| Booking selector | Selected option gets a border change, highlight background, slight lift and a check mark. 3-step progress indicator. Summary and price swap smoothly. Slot buttons have hover and press states. Real slots come from `/api/slots`; there are no fake confirmations. |
| Booking engine (`/book-consultation`) | Progress bar fills step by step. Back navigation, entered data, loading states, validation and double-submit protection were already in place and are unchanged. |
| How booking works | 5-step timeline. The connecting line grows with scroll, and each step's number lights up as it is reached. Vertical on mobile. |
| Rishikesh / Shri Vidya | Full-width photo reveal with parallax. Overlapping text card. Side-wipe image. Ornamental divider. Tradition markers appear one by one. Uses existing ashram and havan photographs only. |
| Testimonials | Carousel with drag/swipe, arrow keys, pagination dots, animated quote mark and clear author name. Existing testimonials only; no ratings. |
| Academy and Store | Cards appear one by one. Hover lift. Image zoom (1.05; products cross-fade to their second photo). Animated "View course" / "View product" arrows. Real prices. Badges only where the product data has them. |
| FAQ | Accordion opens by animating its height with CSS (no layout jump). Rotating chevron. Clear focus and open states. Answers stay in the page HTML for the FAQ structured data. |
| Footer | Ornament draws on. Columns reveal. Links get an underline on hover. Book Consultation and WhatsApp buttons. |

## Files
- **New:** `components/motion/SplitText.tsx`, `Mandala.tsx`, `Ornament.tsx`, `ScrollProgress.tsx`.
- **Modified:**
  - `app/globals.css`
  - `components/motion/MotionRoot.tsx`
  - `app/(site)/page.tsx`
  - `app/(site)/about/page.tsx`
  - `app/(site)/layout.tsx`
  - `app/(site)/template.tsx`
  - `components/layout/Header.tsx`
  - `components/layout/Footer.tsx`
  - `components/home/ConsultationSelector.tsx`
  - `components/home/BookingSteps.tsx`
  - `components/home/TestimonialShowcase.tsx`
  - `components/cards/Cards.tsx`
  - `components/ui/Faq.tsx`
  - `components/ui/primitives.tsx`
  - `components/booking/BookingEngine.tsx` (progress bar only)
- **Fixes found during QA:**
  - `app/(site)/membership/page.tsx` now renders on every request, so a plan appears the moment it is published.
  - The meta description no longer claims "12+ years" (`app/layout.tsx`, `lib/cms.ts`).
  - The v2 smoke test now picks dates inside the 7–15 day booking window.

## QA results (local production build)
Motion QA covered 28 page views: 7 pages × 4 viewports (desktop 1440, tablet 820, iPhone 390, Android 360), with motion on and the page scrolled through.

| Check | Result |
|---|---|
| Content still hidden after scrolling | 0 |
| Headings left unrevealed | 0 |
| Horizontal overflow | 0 px on every viewport |
| Console errors / page errors | 0 |
| Reduced motion: hidden elements on load | 0 |
| Booking selector: option change updates the summary and price | ✓ |
| FAQ opens with the keyboard-accessible button | ✓ |
| Backend suites | 43/43 and 63/63 |
| Kundli engine checks | pass |

### Lighthouse (mobile, simulated slow 4G)
| Page | Perf | A11y | Best pr. | SEO | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|
| Home | 77 | 100 | 96 | 100 | 4.4 s | 0.002 | 300 ms |
| Booking | 87 | 100 | 96 | 100 | 3.9 s | 0 | 130 ms |
| About | 83 | 100 | 96 | 100 | 4.0 s | 0.002 | 240 ms |
| Store | 81 | 100 | 96 | 100 | 4.6 s | 0 | 160 ms |

Scores are in line with the static light redesign (home 78), so the motion layer did not cost performance.

Screenshots are in `docs/screenshots/motion/`:
- hero and full homepage at desktop, tablet, iPhone and Android sizes
- booking selector
- scrolled header
- Vedic Services dropdown
- mobile menu

## Remaining items / approvals needed
1. **Safari:** tested in Chromium only; this environment has no WebKit. Check the preview on a real iPhone and in Safari on a Mac, especially the arch mask (`clip-path` with `round`) and the swipe carousel.
2. **Mobile LCP of about 4 s under throttling:** this is the logo and hero image, not the animation. Next step: an SVG logo and a pre-sized hero portrait.
3. **Custom cursor:** deliberately not added. The brief allows one only if it clearly improves usability, and it would not here.
4. **"Guruji" in service data:** some package features (e.g. "video session with Guruji") still come from the original data. The client needs to decide whether to change them (carried over from the redesign report).
5. **Production:** nothing is deployed beyond the development preview.
