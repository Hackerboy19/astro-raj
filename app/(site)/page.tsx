import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, Check, Flame, Gem, HeartPulse, Home as HomeIcon, Lock, MapPin, MessageCircle, ScrollText, ShieldCheck, Sparkles, UserRound, Video } from "lucide-react";
import BookingSteps from "@/components/home/BookingSteps";
import SplitText from "@/components/motion/SplitText";
import Mandala from "@/components/motion/Mandala";
import Ornament from "@/components/motion/Ornament";
import ConsultationSelector from "@/components/home/ConsultationSelector";
import TestimonialShowcase from "@/components/home/TestimonialShowcase";
import Faq from "@/components/ui/Faq";
import { SectionHeading } from "@/components/ui/primitives";
import { CourseCard, ProductCard } from "@/components/cards/Cards";
import { CATEGORY_PAGES, SERVICE_NAMES, consultationPackages, courses, faqs, pricingMatrix, products, site, whatsappLink } from "@/lib/content";
import { getContent, siteTestimonials } from "@/lib/server/content-store";
import { applyOverrides } from "@/lib/server/commerce";

export const revalidate = 300;

const CATEGORY_ICONS = { astrology: Sparkles, vastu: HomeIcon, puja: Flame, "mantra-diksha": ScrollText, ayurveda: HeartPulse, gemstones: Gem } as const;

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getContent("homeSeo");
  return { title: { absolute: seo.title }, description: seo.description, alternates: { canonical: "/" } };
}

export default async function HomePage() {
  const [hero, note, testimonials] = await Promise.all([getContent("hero"), getContent("consultationNote"), siteTestimonials()]);
  const store = (await applyOverrides(products)).filter((p) => p.inStock).sort((a, b) => Number(!!b.featured) - Number(!!a.featured)).slice(0, 4);
  const featured = courses.filter((c) => c.featured).slice(0, 3);
  const academy = featured.length >= 3 ? featured : courses.slice(0, 3);
  const from = Math.min(...pricingMatrix.map((t) => t.price));

  return (
    <>
      {/* 2 — Hero: who Rajat Thakur is, what he offers, how to book */}
      <section className="paper relative overflow-hidden bg-cosmic-radial pb-20 pt-32 sm:pt-36 lg:pb-28 lg:pt-40">
        <Mandala className="pointer-events-none absolute -right-40 -top-24 -z-10 h-[680px] w-[680px] text-gold-deep/[0.13] sm:-right-24 lg:right-[-6rem] lg:top-[-4rem] lg:h-[820px] lg:w-[820px]" />
        <div className="container-x grid items-center gap-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
          <div>
            <p className="eyebrow flex items-center gap-3 rise-in"><span className="h-px w-8 bg-gold/60" />{hero.eyebrow}</p>
            <SplitText as="h1" mode="hero" delay={0.12} className="display-xl mt-5 lg:text-[clamp(3rem,4.6vw,4.6rem)]" segments={[hero.headline, { text: hero.highlight, className: "gold-text", as: "em" }]} />
            <p className="lead mt-6 max-w-xl rise-in" style={{ animationDelay: "0.75s" }}>{hero.lead}</p>
            <div className="mt-9 flex flex-wrap items-center gap-3 rise-in" style={{ animationDelay: "0.9s" }}>
              <Link href="/book-consultation" className="btn-gold px-7 py-3.5">Book a Consultation <ArrowRight className="h-4 w-4" /></Link>
              <Link href="/about" className="btn-ghost px-7 py-3.5">Know Rajat Thakur</Link>
            </div>
            <ul className="mt-10 grid max-w-xl grid-cols-1 gap-x-6 gap-y-3 text-sm text-lavender sm:grid-cols-2">
              {([[UserRound, "Personal one-to-one consultation"], [Video, "Audio and video options"], [Lock, "Confidential sessions"], [MapPin, "Rishikesh spiritual practice"]] as const).map(([Icon, t], n) => (
                <li key={t} className="flex items-center gap-2.5 rise-in" style={{ animationDelay: `${1.05 + n * 0.12}s` }}>
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-line bg-card text-gold"><Icon className="h-4 w-4 icon-pop" style={{ animationDelay: `${1.15 + n * 0.12}s` }} /></span>{t}
                </li>
              ))}
            </ul>
          </div>
          <div className="relative mx-auto w-full max-w-[460px]">
            {/* layered depth: sandstone arch, fine gold arch, olive seal */}
            <div aria-hidden className="absolute -left-6 top-10 bottom-[-1.5rem] w-full rounded-t-[999px] rounded-b-[2.5rem] bg-sand fade-in" style={{ animationDelay: "0.3s" }} />
            <div aria-hidden className="absolute -right-5 -top-5 bottom-6 w-full rounded-t-[999px] rounded-b-[2.5rem] border border-gold-deep/35 fade-in" style={{ animationDelay: "0.6s" }} />
            <div aria-hidden className="float-y absolute -left-3 top-24 z-10 hidden h-16 w-16 place-items-center rounded-full border border-line bg-card text-gold-deep shadow-[var(--shadow-gold)] sm:grid">
              <svg viewBox="0 0 40 40" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="1"><path d="M20 6c5 6 5 12 0 18-5-6-5-12 0-18Z" /><path d="M20 24c-6-1-10-5-12-10 6 0 10 3 12 10Zm0 0c6-1 10-5 12-10-6 0-10 3-12 10Z" /><path d="M8 30h24" /></svg>
            </div>
            <div className="portrait-mask relative aspect-[4/5] overflow-hidden rounded-t-[999px] rounded-b-[2rem] bg-sand shadow-[0_40px_80px_-50px_rgb(56_41_31/0.6)]">
              <div className="absolute inset-0" data-parallax="0.08">
                <Image src="/images/astrologer-rajat-study-portrait.jpg" alt="Astrologer Rajat Thakur" fill priority sizes="(min-width:1024px) 460px, 90vw" className="portrait-settle object-cover object-[50%_35%]" />
              </div>
            </div>
            <div className="absolute -bottom-6 left-1/2 z-10 w-[86%] -translate-x-1/2 rounded-2xl border border-line bg-card/95 px-5 py-4 text-center shadow-[var(--shadow-gold)] backdrop-blur rise-in" style={{ animationDelay: "1.1s" }}>
              <p className="font-[family-name:var(--font-display)] text-xl leading-tight">Astrologer Rajat Thakur</p>
              <p className="mt-0.5 text-xs text-lavender">Vedic astrologer · Shri Vidya sadhak · Rishikesh</p>
            </div>
          </div>
        </div>
      </section>

      {/* 3 — Introduction to Rajat Thakur (editorial) */}
      <section className="paper relative overflow-hidden bg-sand py-24 sm:py-32">
        <div className="container-x grid items-center gap-14 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
          <div data-reveal="left" className="relative mx-auto w-full max-w-md">
            <Mandala turning={false} className="absolute -inset-10 text-gold-deep/[0.12]" />
            <div className="relative aspect-square overflow-hidden rounded-full bg-card shadow-[var(--shadow-gold)]">
              <div className="absolute inset-0" data-parallax="0.06">
                <Image src="/images/astrologer-rajat-thakur.png" alt="Rajat Thakur in a cream kurta with rudraksha mala" fill sizes="(min-width:1024px) 420px, 85vw" className="object-contain object-bottom pt-6" />
              </div>
            </div>
            <div data-reveal="scale" data-reveal-delay="0.3" className="absolute -bottom-4 right-0 rounded-2xl border border-line bg-card px-5 py-3 shadow-[var(--shadow-gold)] sm:-right-6">
              <p className="font-[family-name:var(--font-label)] text-[10px] tracking-[0.24em] text-gold-deep">SHRI VIDYA SADHAK</p>
              <p className="font-[family-name:var(--font-display)] text-lg">Muni Ki Reti, Rishikesh</p>
            </div>
          </div>
          <div>
            <p data-reveal className="eyebrow">Meet your astrologer</p>
            <SplitText className="display-lg mt-4" segments={["Rajat Thakur"]} />
            <Ornament className="mt-5" />
            <blockquote data-reveal className="mt-6 border-l-2 border-gold/40 pl-5 font-[family-name:var(--font-display)] text-2xl italic leading-snug text-ivory sm:text-[1.7rem]">
              “True astrology is an awakening of conscience, not an instrument for inducing anxiety.”
            </blockquote>
            <div data-reveal className="mt-6 space-y-4 text-[15px] leading-relaxed text-lavender">
              <p>From an early age in Uttarakhand, Rajat Thakur was drawn to the rhythms of the cosmos and the sacred geometry of the Tantras. He pursued classical study under traditional pandits and was initiated into Shri Vidya Upasana by Jagatguru Shankaracharya Swaroopananda Saraswati.</p>
              <p>Before every session he studies your Janma Kundli, Navamsha (D9), Dashamsha (D10) and current Mahadasha himself. Remedies emphasise daily mantras, mindful action and charity — and certified gemstones only when the planet is a true functional benefic.</p>
            </div>
            <ul data-stagger className="mt-8 grid gap-3 sm:grid-cols-2">
              {["Rooted in Brihat Parashara Hora Shastra & Jaimini Sutras", "No fear-based predictions or false guarantees", "Confidential, judgment-free sessions", "Practising on the banks of Maa Ganga"].map((t) => (
                <li key={t} className="flex gap-2.5 rounded-xl border border-line bg-card/70 px-3.5 py-3 text-sm"><Check className="mt-0.5 h-4 w-4 shrink-0 text-olive" />{t}</li>
              ))}
            </ul>
            <div data-reveal className="mt-9 flex flex-wrap gap-3">
              <Link href="/about" className="btn-ghost">Read his full story <ArrowRight className="h-4 w-4" /></Link>
              <Link href="/book-consultation" className="btn-gold">Book with Rajat Thakur</Link>
            </div>
          </div>
        </div>
      </section>

      {/* 4 — Service categories (offerings of his practice, not profiles) */}
      <section className="py-24 sm:py-32">
        <div className="container-x">
          <div className="text-center">
            <p data-reveal className="eyebrow">Services</p>
            <SplitText className="display-lg mx-auto mt-4 max-w-3xl" segments={["How Astrologer Rajat Thakur can", { text: "guide you", className: "gold-text", as: "em" }]} />
            <p data-reveal className="lead mx-auto mt-5 max-w-2xl">Every consultation, ritual and remedy is offered through his personal practice in Rishikesh.</p>
            <Ornament className="mx-auto mt-6" />
          </div>
          <div data-stagger className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {CATEGORY_PAGES.map((c) => {
              const Icon = CATEGORY_ICONS[c.id];
              return (
                <Link key={c.slug} href={`/services/${c.slug}`}
                  className="group flex flex-col overflow-hidden rounded-[var(--radius-card)] border border-line bg-card transition-[transform,box-shadow,border-color,background-color] duration-[400ms] ease-[var(--ease-cosmic)] hover:-translate-y-1.5 hover:border-gold/35 hover:bg-[#fffaf2] hover:shadow-[var(--shadow-glow)] motion-reduce:hover:translate-y-0">
                  <div className="relative aspect-[16/10] overflow-hidden bg-sand">
                    <Image src={c.image} alt="" fill sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw" className="object-cover transition-transform duration-700 ease-[var(--ease-cosmic)] group-hover:scale-[1.05]" />
                    <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-brown/25 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
                  </div>
                  <div className="flex flex-1 flex-col p-6">
                    <span className="-mt-12 mb-4 grid h-12 w-12 place-items-center rounded-full border-4 border-card bg-sand text-gold transition-colors duration-300 group-hover:bg-terracotta group-hover:text-card"><Icon className="h-5 w-5" /></span>
                    <h3 className="font-[family-name:var(--font-display)] text-2xl">{SERVICE_NAMES[c.id]}</h3>
                    <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-lavender">{c.blurb}</p>
                    <span className="mt-auto inline-flex items-center gap-2 pt-5 text-sm font-semibold text-gold">Explore service <ArrowRight className="h-4 w-4" /></span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5 — Book a personal consultation (approved pricing, live slots) */}
      <section id="book" className="paper relative scroll-mt-24 overflow-hidden bg-sand py-24 sm:py-32">
        <Mandala className="pointer-events-none absolute -left-60 top-10 -z-10 h-[560px] w-[560px] text-gold-deep/[0.08]" />
        <div className="container-x">
          <div className="text-center">
            <p data-reveal className="eyebrow">Personal consultation</p>
            <SplitText className="display-lg mx-auto mt-4 max-w-3xl" segments={["Book a one-to-one session", { text: "with Rajat Thakur", className: "gold-text", as: "em" }]} />
            <p data-reveal className="lead mx-auto mt-5 max-w-2xl">Choose audio or video, 15 or 30 minutes, and a standard or urgent appointment. Every session is conducted personally by Rajat Thakur.</p>
          </div>
          <div className="mt-14" data-reveal="scale">
            <ConsultationSelector tiers={pricingMatrix} whatsapp={whatsappLink()} note={note} features={Object.fromEntries(consultationPackages.map((p) => [p.id, p.features]))} />
          </div>
        </div>
      </section>

      {/* 6 — How booking works */}
      <section className="py-24 sm:py-32">
        <div className="container-x">
          <div className="text-center">
            <p data-reveal className="eyebrow">Simple process</p>
            <SplitText className="display-lg mt-4" segments={["How booking works"]} />
            <p data-reveal className="lead mx-auto mt-5 max-w-2xl">Five clear steps from choosing your session to speaking with Rajat Thakur.</p>
          </div>
          <div className="mt-16"><BookingSteps /></div>
        </div>
      </section>

      {/* 7 — Rishikesh & spiritual tradition (cinematic editorial) */}
      <section className="paper relative isolate overflow-hidden bg-sand">
        <div className="relative h-[52vh] min-h-[340px] overflow-hidden sm:h-[62vh]" data-mask>
          <div className="absolute inset-[-8%_0]" data-parallax="0.12">
            <Image src="/images/ashram-sanctuary-bg.jpg" alt="Lamps glowing at a riverside ashram in Rishikesh" fill sizes="100vw" className="object-cover object-[50%_60%]" />
          </div>
          <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-sand to-transparent" />
        </div>
        <div className="container-x relative -mt-28 pb-24 sm:-mt-36 sm:pb-32">
          <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-14">
            <div data-reveal className="rounded-[2rem] border border-line bg-card/95 p-8 shadow-[var(--shadow-gold)] backdrop-blur sm:p-12">
              <p className="eyebrow">Rishikesh · Shri Vidya parampara</p>
              <SplitText className="display-lg mt-4" segments={["On the banks of", { text: "Maa Ganga", className: "gold-text", as: "em" }]} />
              <Ornament className="mt-5" />
              <p className="lead mt-6">Rajat Thakur practises at Muni Ki Reti, Rishikesh, following the Advaita and Vedic traditions, with Shri Vidya Diksha from Jagatguru Shankaracharya Swaroopananda Saraswati.</p>
              <div className="mt-9 flex flex-wrap gap-3">
                <Link href="/services/online-puja" className="btn-gold">Explore Poojas & Havans <ArrowRight className="h-4 w-4" /></Link>
                <Link href="/services/mantra-diksha" className="btn-ghost">Mantra Diksha & Sadhana</Link>
              </div>
            </div>
            <div className="grid content-end gap-4">
              <div data-mask="side" className="relative aspect-[16/10] overflow-hidden rounded-[1.5rem]">
                <Image src="/images/services/pooja-services-havans.jpg" alt="Havan performed with Vedic mantras" fill sizes="(min-width:1024px) 40vw, 100vw" className="object-cover" />
              </div>
              <ul data-stagger className="grid gap-3 sm:grid-cols-2">
                {[["Guru parampara", "Shri Vidya Diksha in the Shankaracharya tradition."], ["Parashara & Jaimini", "Classical texts guide every reading."], ["Poojas & Havans", "Personal Gotra Sankalp — online live or in person."], ["Prasadam to your door", "Energised raksha and sacred ash sent after the pooja."]].map(([t, d]) => (
                  <li key={t} className="rounded-2xl border border-line bg-card p-4">
                    <p className="font-[family-name:var(--font-display)] text-lg">{t}</p>
                    <p className="mt-0.5 text-sm text-lavender">{d}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 8 — Client experiences (existing testimonials from the live site) */}
      <section className="py-24 sm:py-32">
        <div className="container-x">
          <SectionHeading eyebrow="Client experiences" title="In their own words" lead="Feedback shared by people who consulted Rajat Thakur." />
          <div className="mt-14" data-reveal><TestimonialShowcase items={testimonials} /></div>
        </div>
      </section>

      {/* 9 — Academy (secondary) */}
      <section className="bg-sand py-24 sm:py-32">
        <div className="container-x">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
            <SectionHeading align="left" eyebrow="Astro Raj Academy" title="Learn Vedic sciences with Rajat Thakur" lead="Courses in astrology, Vastu and numerology, taught through his practice." />
            <Link href="/courses" data-reveal className="btn-ghost shrink-0">All courses <ArrowRight className="h-4 w-4" /></Link>
          </div>
          <div data-stagger className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {academy.map((c) => <CourseCard key={c.slug} course={c} />)}
          </div>
        </div>
      </section>

      {/* 10 — Sacred store (kept separate from the consultation journey) */}
      <section className="py-24 sm:py-32">
        <div className="container-x">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
            <SectionHeading align="left" eyebrow="Sacred Store" title="Gemstones & spiritual articles" lead="Selected items, energised in Rishikesh. Ask Rajat Thakur before wearing any gemstone." />
            <Link href="/shop" data-reveal className="btn-ghost shrink-0">Visit the store <ArrowRight className="h-4 w-4" /></Link>
          </div>
          <div data-stagger className="mt-12 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {store.map((p) => <div key={p.slug}><ProductCard product={p} /></div>)}
          </div>
        </div>
      </section>

      {/* 11 — FAQs */}
      <section className="bg-sand py-24 sm:py-32">
        <div className="container-x grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <SectionHeading align="left" eyebrow="FAQs" title="Frequently asked questions" lead="Consultations, birth details, appointments, poojas, gemstones, payments and rescheduling." />
            <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" data-reveal className="btn-ghost mt-8"><MessageCircle className="h-4 w-4" />Ask on WhatsApp</a>
          </div>
          <Faq items={faqs} tone="light" schema={false} />
        </div>
      </section>

      {/* 12 — Final CTA */}
      <section className="py-24 sm:py-32">
        <div className="container-x">
          <div data-reveal="scale" className="paper relative mx-auto max-w-3xl overflow-hidden rounded-[2rem] border border-line bg-card px-6 py-14 text-center shadow-[var(--shadow-gold)] sm:px-14">
            <Mandala className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[620px] w-[620px] -translate-x-1/2 -translate-y-1/2 text-gold-deep/[0.07]" />
            <Ornament className="mx-auto" />
            <SplitText className="display-lg mt-5" segments={["Begin your journey with", { text: "personal Vedic guidance", className: "gold-text", as: "em" }]} />
            <p className="lead mx-auto mt-5 max-w-xl">Speak one-to-one with Astrologer Rajat Thakur. Audio or video consultations from ₹{from.toLocaleString("en-IN")}. {site.officeHours}.</p>
            <div className="mt-9 flex flex-wrap justify-center gap-3">
              <Link href="/book-consultation" className="btn-gold px-7 py-3.5">Book Consultation <ArrowRight className="h-4 w-4" /></Link>
              <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className="btn-ghost px-7 py-3.5"><MessageCircle className="h-4 w-4" />Chat on WhatsApp</a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
