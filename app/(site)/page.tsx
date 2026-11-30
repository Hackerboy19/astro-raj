import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, Check, Flame, Gem, HeartPulse, Home as HomeIcon, Lock, MapPin, MessageCircle, ScrollText, ShieldCheck, Sparkles, UserRound, Video } from "lucide-react";
import BookingSteps from "@/components/home/BookingSteps";
import ConsultationSelector from "@/components/home/ConsultationSelector";
import TestimonialShowcase from "@/components/home/TestimonialShowcase";
import Faq from "@/components/ui/Faq";
import { SectionHeading } from "@/components/ui/primitives";
import { CourseCard, ProductCard } from "@/components/cards/Cards";
import { CATEGORY_PAGES, SERVICE_NAMES, consultationPackages, courses, faqs, pricingMatrix, products, site, testimonials, whatsappLink } from "@/lib/content";
import { getContent } from "@/lib/server/content-store";
import { applyOverrides } from "@/lib/server/commerce";

export const revalidate = 300;

const CATEGORY_ICONS = { astrology: Sparkles, vastu: HomeIcon, puja: Flame, "mantra-diksha": ScrollText, ayurveda: HeartPulse, gemstones: Gem } as const;

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getContent("homeSeo");
  return { title: { absolute: seo.title }, description: seo.description, alternates: { canonical: "/" } };
}

export default async function HomePage() {
  const [hero, note] = await Promise.all([getContent("hero"), getContent("consultationNote")]);
  const store = (await applyOverrides(products)).filter((p) => p.inStock).sort((a, b) => Number(!!b.featured) - Number(!!a.featured)).slice(0, 4);
  const featured = courses.filter((c) => c.featured).slice(0, 3);
  const academy = featured.length >= 3 ? featured : courses.slice(0, 3);
  const from = Math.min(...pricingMatrix.map((t) => t.price));

  return (
    <>
      {/* 2 — Hero: who Rajat Thakur is, what he offers, how to book */}
      <section className="relative overflow-hidden bg-cosmic-radial pb-16 pt-32 sm:pt-36 lg:pb-24 lg:pt-40">
        <div className="container-x grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
          <div>
            <p className="eyebrow rise-in">{hero.eyebrow}</p>
            <h1 className="display-xl mt-5 rise-in" style={{ animationDelay: "0.1s" }}>
              {hero.headline} <em className="gold-text">{hero.highlight}</em>
            </h1>
            <p className="lead mt-6 max-w-xl rise-in" style={{ animationDelay: "0.2s" }}>{hero.lead}</p>
            <div className="mt-9 flex flex-wrap items-center gap-3 rise-in" style={{ animationDelay: "0.3s" }}>
              <Link href="/book-consultation" className="btn-gold px-7 py-3.5">Book a Consultation <ArrowRight className="h-4 w-4" /></Link>
              <Link href="/about" className="btn-ghost px-7 py-3.5">Know Rajat Thakur</Link>
            </div>
            <ul className="mt-10 grid max-w-xl grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2 text-lavender rise-in" style={{ animationDelay: "0.4s" }}>
              {([[UserRound, "Personal one-to-one consultation"], [Video, "Audio and video options"], [Lock, "Confidential sessions"], [MapPin, "Rishikesh spiritual practice"]] as const).map(([Icon, t]) => (
                <li key={t} className="flex items-center gap-2.5"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-sand text-gold"><Icon className="h-4 w-4" /></span>{t}</li>
              ))}
            </ul>
          </div>
          <div className="relative mx-auto w-full max-w-[460px] fade-in">
            <div aria-hidden className="absolute -inset-4 rounded-t-[999px] rounded-b-[2.5rem] border border-gold-deep/25" />
            <div className="relative aspect-[4/5] overflow-hidden rounded-t-[999px] rounded-b-[2rem] bg-sand shadow-[0_40px_80px_-50px_rgb(56_41_31/0.6)]">
              <Image src="/images/astrologer-rajat-study-portrait.jpg" alt="Astrologer Rajat Thakur" fill priority sizes="(min-width:1024px) 460px, 90vw" className="object-cover object-[50%_35%]" />
            </div>
            <div className="absolute -bottom-6 left-1/2 w-[86%] -translate-x-1/2 rounded-2xl border border-line bg-card px-5 py-4 text-center shadow-[var(--shadow-gold)]">
              <p className="font-[family-name:var(--font-display)] text-xl leading-tight">Astrologer Rajat Thakur</p>
              <p className="mt-0.5 text-xs text-lavender">Vedic astrologer · Shri Vidya sadhak · Rishikesh</p>
            </div>
          </div>
        </div>
      </section>

      {/* 3 — Introduction to Rajat Thakur */}
      <section className="bg-sand py-24 sm:py-32">
        <div className="container-x grid items-center gap-14 lg:grid-cols-[0.9fr_1.1fr]">
          <div data-reveal className="relative mx-auto w-full max-w-md">
            <div className="relative aspect-square overflow-hidden rounded-full bg-card">
              <Image src="/images/astrologer-rajat-thakur.png" alt="Rajat Thakur in a cream kurta with rudraksha mala" fill sizes="(min-width:1024px) 420px, 85vw" className="object-contain object-bottom pt-6" />
            </div>
          </div>
          <div>
            <p data-reveal className="eyebrow">Meet your astrologer</p>
            <h2 data-reveal className="display-lg mt-4">Rajat Thakur</h2>
            <p data-reveal className="mt-3 font-[family-name:var(--font-display)] text-2xl italic text-lavender">Spiritual mentor, Vedic astrologer and initiated Shri Vidya practitioner.</p>
            <div data-reveal className="mt-6 space-y-4 text-[15px] leading-relaxed text-lavender">
              <p>From an early age in Uttarakhand, Rajat Thakur was drawn to the rhythms of the cosmos and the sacred geometry of the Tantras. He pursued classical study under traditional pandits and was initiated into Shri Vidya Upasana by Jagatguru Shankaracharya Swaroopananda Saraswati.</p>
              <p>Before every session he studies your Janma Kundli, Navamsha (D9), Dashamsha (D10) and current Mahadasha himself. Remedies emphasise daily mantras, mindful action and charity — and certified gemstones only when the planet is a true functional benefic.</p>
            </div>
            <ul data-reveal className="mt-8 grid gap-3 sm:grid-cols-2">
              {["Rooted in Brihat Parashara Hora Shastra & Jaimini Sutras", "No fear-based predictions or false guarantees", "Confidential, judgment-free sessions", "Practising on the banks of Maa Ganga"].map((t) => (
                <li key={t} className="flex gap-2.5 text-sm"><Check className="mt-0.5 h-4 w-4 shrink-0 text-olive" />{t}</li>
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
          <SectionHeading eyebrow="Services" title="How Astrologer Rajat Thakur can guide you" lead="Every consultation, ritual and remedy is offered through his personal practice in Rishikesh." />
          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {CATEGORY_PAGES.map((c, i) => {
              const Icon = CATEGORY_ICONS[c.id];
              return (
                <Link key={c.slug} href={`/services/${c.slug}`} data-reveal data-reveal-delay={i * 0.05}
                  className="group flex flex-col overflow-hidden rounded-[var(--radius-card)] border border-line bg-card transition duration-500 hover:-translate-y-1 hover:border-gold/40 hover:shadow-[var(--shadow-glow)] motion-reduce:hover:translate-y-0">
                  <div className="relative aspect-[16/10] overflow-hidden bg-sand">
                    <Image src={c.image} alt="" fill sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw" className="object-cover transition duration-700 group-hover:scale-105" />
                  </div>
                  <div className="flex flex-1 flex-col p-6">
                    <span className="-mt-12 mb-4 grid h-12 w-12 place-items-center rounded-full border-4 border-card bg-sand text-gold"><Icon className="h-5 w-5" /></span>
                    <h3 className="font-[family-name:var(--font-display)] text-2xl">{SERVICE_NAMES[c.id]}</h3>
                    <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-lavender">{c.blurb}</p>
                    <span className="mt-auto inline-flex items-center gap-2 pt-5 text-sm font-semibold text-gold">Explore service <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5 — Book a personal consultation (approved pricing, live slots) */}
      <section id="book" className="scroll-mt-24 bg-sand py-24 sm:py-32">
        <div className="container-x">
          <SectionHeading eyebrow="Personal consultation" title={<>Book a one-to-one session <em className="gold-text">with Rajat Thakur</em></>}
            lead="Choose audio or video, 15 or 30 minutes, and a standard or urgent appointment. Every session is conducted personally by Rajat Thakur." />
          <div className="mt-14" data-reveal>
            <ConsultationSelector tiers={pricingMatrix} whatsapp={whatsappLink()} note={note} features={Object.fromEntries(consultationPackages.map((p) => [p.id, p.features]))} />
          </div>
        </div>
      </section>

      {/* 6 — How booking works */}
      <section className="py-24 sm:py-32">
        <div className="container-x">
          <SectionHeading eyebrow="Simple process" title="How booking works" lead="Five clear steps from choosing your session to speaking with Rajat Thakur." />
          <div className="mt-14"><BookingSteps /></div>
        </div>
      </section>

      {/* 7 — Rishikesh & spiritual tradition */}
      <section className="relative isolate overflow-hidden bg-sand py-24 sm:py-32">
        <div className="container-x grid items-center gap-14 lg:grid-cols-2">
          <div data-reveal className="relative order-last grid grid-cols-2 gap-4 lg:order-first">
            <div data-mask className="relative aspect-[3/4] overflow-hidden rounded-[1.5rem]">
              <Image src="/images/ashram-sanctuary-bg.jpg" alt="Ashram sanctuary in Rishikesh" fill sizes="(min-width:1024px) 280px, 45vw" className="object-cover" />
            </div>
            <div data-mask className="relative mt-12 aspect-[3/4] overflow-hidden rounded-[1.5rem]">
              <Image src="/images/services/pooja-services-havans.jpg" alt="Havan performed with Vedic mantras" fill sizes="(min-width:1024px) 280px, 45vw" className="object-cover" />
            </div>
          </div>
          <div>
            <p data-reveal className="eyebrow">Rishikesh · Shri Vidya parampara</p>
            <h2 data-reveal className="display-lg mt-4">On the banks of <em className="gold-text">Maa Ganga</em></h2>
            <p data-reveal className="lead mt-6">Rajat Thakur practises at Muni Ki Reti, Rishikesh, following the Advaita and Vedic traditions, with Shri Vidya Diksha from Jagatguru Shankaracharya Swaroopananda Saraswati.</p>
            <div data-reveal className="mt-9 grid gap-4 sm:grid-cols-2">
              {[["Guru parampara", "Shri Vidya Diksha in the Shankaracharya tradition."], ["Parashara & Jaimini", "Classical texts guide every reading."], ["Poojas & Havans", "Personal Gotra Sankalp — online live or in person."], ["Prasadam to your door", "Energised raksha and sacred ash sent after the pooja."]].map(([t, d]) => (
                <div key={t} className="rounded-2xl border border-line bg-card p-5">
                  <p className="font-[family-name:var(--font-display)] text-xl">{t}</p>
                  <p className="mt-1 text-sm text-lavender">{d}</p>
                </div>
              ))}
            </div>
            <div data-reveal className="mt-9 flex flex-wrap gap-3">
              <Link href="/services/online-puja" className="btn-gold">Explore Poojas & Havans</Link>
              <Link href="/services/mantra-diksha" className="btn-ghost">Mantra Diksha & Sadhana</Link>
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
          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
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
          <div className="mt-12 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {store.map((p) => <div key={p.slug} data-reveal><ProductCard product={p} /></div>)}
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
          <Faq items={faqs} tone="light" />
        </div>
      </section>

      {/* 12 — Final CTA */}
      <section className="py-24 sm:py-32">
        <div className="container-x">
          <div data-reveal className="mx-auto max-w-3xl rounded-[2rem] border border-line bg-card px-6 py-14 text-center shadow-[var(--shadow-gold)] sm:px-14">
            <ShieldCheck className="mx-auto h-8 w-8 text-gold" />
            <h2 className="display-lg mt-5">Begin your journey with personal Vedic guidance</h2>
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
