import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, Flame, Gem, GraduationCap, HeartPulse, Home as HomeIcon, MessageCircle, ScrollText, ShieldCheck, Sparkles, Video, Phone } from "lucide-react";
import Starfield from "@/components/motion/Starfield";
import SacredGeometry from "@/components/motion/SacredGeometry";
import SplitHeadline from "@/components/motion/SplitHeadline";
import MagneticButton from "@/components/ui/MagneticButton";
import HeroVisual from "@/components/home/HeroVisual";
import BookingSteps from "@/components/home/BookingSteps";
import Faq from "@/components/ui/Faq";
import { SectionHeading, GoldDivider } from "@/components/ui/primitives";
import { CourseCard, ProductCard, TestimonialCard } from "@/components/cards/Cards";
import { CATEGORY_PAGES, STATS, consultationPackages, courses, faqs, products, site, testimonials, whatsappLink } from "@/lib/content";
import { inr } from "@/lib/format";
import { applyOverrides } from "@/lib/server/commerce";

export const revalidate = 300;

const CATEGORY_ICONS = { astrology: Sparkles, vastu: HomeIcon, puja: Flame, "mantra-diksha": ScrollText, ayurveda: HeartPulse, gemstones: Gem } as const;

export default async function HomePage() {
  const gemstones = (await applyOverrides(products)).filter((p) => p.category === "gemstones" && p.inStock).sort((a, b) => Number(!!b.featured) - Number(!!a.featured)).slice(0, 4);
  const featuredCourses = courses.filter((c) => c.featured).slice(0, 3);
  const academy = featuredCourses.length >= 3 ? featuredCourses : courses.slice(0, 3);

  return (
    <>
      {/* 1 — Cinematic hero */}
      <section className="relative isolate overflow-hidden bg-cosmic-radial noise pt-28 sm:pt-36 lg:min-h-[100svh]">
        <Starfield />
        <SacredGeometry spin="rev" className="pointer-events-none absolute -left-48 top-[18rem] -z-10 h-[620px] w-[620px] text-purple/50" />
        <div className="container-x grid items-center gap-10 pb-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-6 lg:pb-0">
          <div className="relative z-10 py-6 lg:py-16">
            <p className="chip mb-6 rise-in"><span className="h-1.5 w-1.5 rounded-full bg-gold" />Authentic Vedic Astrology & Shri Vidya Parampara</p>
            <SplitHeadline className="display-xl">
              Find Clarity in Your Career, Relationships & Life Through <em className="gold-text italic">Vedic Astrology</em>
            </SplitHeadline>
            <p className="lead mt-6 max-w-xl rise-in" style={{ animationDelay: "0.55s" }}>
              Personalized Vedic Astrology, Kundli Analysis, Sacred Pujas & Spiritual Guidance by <strong className="font-semibold text-ivory">Astrologer Rajat Thakur</strong>. Compassionate, non-fear-based insights from the banks of holy Maa Ganga in Rishikesh.
            </p>
            <ul className="mt-7 flex flex-wrap gap-2.5 rise-in" style={{ animationDelay: "0.7s" }}>
              {[[Video, "Audio & Video Call"], [ShieldCheck, "100% Confidential"], [Check, "No Fear Predictions"]].map(([Icon, label]) => {
                const I = Icon as typeof Video;
                return <li key={label as string} className="chip"><I className="h-3.5 w-3.5" />{label as string}</li>;
              })}
            </ul>
            <div className="mt-9 flex flex-wrap items-center gap-4 rise-in" style={{ animationDelay: "0.85s" }}>
              <MagneticButton href="/book-consultation">Book a Consultation <ArrowRight className="h-4 w-4" /></MagneticButton>
              <MagneticButton href="/services" variant="ghost">Explore Services</MagneticButton>
            </div>
            <p className="mt-7 flex flex-wrap items-center gap-2 text-sm text-lavender rise-in" style={{ animationDelay: "1s" }}>
              Have an urgent question?
              <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-semibold text-gold hover:underline">
                <MessageCircle className="h-4 w-4" />Chat on WhatsApp ({site.phone})
              </a>
            </p>
          </div>
          <HeroVisual years={site.experienceYears} />
        </div>
      </section>

      {/* 2 — Verified trust statistics */}
      <section aria-label="Experience and trust" className="relative border-y border-gold/15 bg-cosmic">
        <div className="container-x grid grid-cols-2 divide-gold/10 lg:grid-cols-4 lg:divide-x">
          {STATS.map((s) => (
            <div key={s.label} data-reveal className="px-4 py-8 text-center sm:py-10">
              <p className="font-[family-name:var(--font-display)] text-4xl text-gold-bright sm:text-5xl">
                <span data-count={s.value} data-suffix={s.suffix}>{s.value.toLocaleString("en-US")}{s.suffix}</span>
              </p>
              <p className="mt-2 text-sm font-semibold text-ivory">{s.label}</p>
              <p className="mt-1 text-xs text-lavender">{s.sub}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 3 — Introduction to Astrologer Rajat Thakur (ivory editorial) */}
      <section className="relative overflow-hidden bg-ivory py-24 text-ink sm:py-32">
        <SacredGeometry spin="slower" className="pointer-events-none absolute -right-32 top-10 h-[520px] w-[520px] text-gold-deep/20" />
        <div className="container-x grid items-center gap-14 lg:grid-cols-[0.9fr_1.1fr]">
          <div data-reveal="scale" className="relative mx-auto w-full max-w-md">
            <div className="frame-gold relative aspect-[5/6] overflow-hidden rounded-[2rem]">
              <Image src="/images/astrologer-rajat-study-portrait-framed.jpg" alt="Astrologer Rajat Thakur in his study" fill sizes="(min-width:1024px) 420px, 90vw" className="object-cover" data-parallax="0.08" />
            </div>
            <div className="absolute -bottom-6 -right-4 rounded-2xl border border-gold-deep/30 bg-ivory px-5 py-4 shadow-xl sm:-right-8">
              <p className="font-[family-name:var(--font-label)] text-[10px] tracking-[0.24em] text-gold-deep">SHRI VIDYA SADHAK</p>
              <p className="font-[family-name:var(--font-display)] text-xl">Initiated by Jagatguru Shankaracharya</p>
            </div>
          </div>
          <div>
            <p data-reveal className="eyebrow text-gold-deep">About Guruji</p>
            <h2 data-reveal className="display-lg mt-4">Astrologer Rajat Thakur</h2>
            <p data-reveal className="mt-3 font-[family-name:var(--font-display)] text-2xl italic text-ink/75">Spiritual mentor, Vedic astrologer, and initiated Shri Vidya practitioner.</p>
            <div data-reveal className="mt-6 space-y-4 text-[15px] leading-relaxed text-ink/75">
              <p>From an early age in Uttarakhand, Guruji was drawn to the eternal rhythms of the cosmos and the sacred geometry of the Tantras. He pursued rigorous classical study under traditional pandits and was formally initiated into the exalted path of Shri Vidya Upasana by Jagatguru Shankaracharya Swaroopananda Saraswati.</p>
              <p>Before your session begins, Guruji studies your Janma Kundli, Navamsha (D9), Dashamsha (D10), and current operative Mahadasha to formulate specific insights without rushing. Remedies emphasize daily mantras, mindful action, charitable acts — and only certified gemstones if the planet is a true functional benefic.</p>
            </div>
            <ul data-reveal className="mt-8 grid gap-3 sm:grid-cols-2">
              {["Rooted in Brihat Parashara Hora Shastra & Jaimini Sutras", "Rejection of fear & false guarantees", "Confidential, judgment-free sessions", "Practising on the banks of Maa Ganga"].map((t) => (
                <li key={t} className="flex gap-2.5 text-sm text-ink/80"><Check className="mt-0.5 h-4 w-4 shrink-0 text-gold-deep" />{t}</li>
              ))}
            </ul>
            <div data-reveal className="mt-9 flex flex-wrap gap-3">
              <Link href="/about" className="btn-ghost-dark">Know Guruji&apos;s Journey <ArrowRight className="h-4 w-4" /></Link>
              <Link href="/book-consultation" className="btn-gold">Book a Consultation</Link>
            </div>
          </div>
        </div>
      </section>

      {/* 4 — Services */}
      <section className="relative overflow-hidden bg-midnight py-24 sm:py-32">
        <div className="container-x">
          <SectionHeading eyebrow="Sacred Offerings" title={<>What guidance are <em className="gold-text not-italic">you seeking?</em></>}
            lead="Choose from our core spiritual offerings designed to bring authentic Vedic wisdom, sacred remedies, and harmonious wellness into your life." />
          <div className="mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {CATEGORY_PAGES.map((c, i) => {
              const Icon = CATEGORY_ICONS[c.id];
              return (
                <Link key={c.slug} href={`/services/${c.slug}`} data-reveal data-reveal-delay={i * 0.05}
                  className="group relative isolate flex min-h-[340px] flex-col justify-end overflow-hidden rounded-[var(--radius-card)] border border-gold/15 p-7">
                  <Image src={c.image} alt="" fill sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw" className="-z-10 object-cover transition duration-[1.4s] ease-[var(--ease-cosmic)] group-hover:scale-110" />
                  <div className="absolute inset-0 -z-10 bg-gradient-to-t from-midnight via-midnight/75 to-midnight/10 transition-opacity duration-700 group-hover:opacity-90" />
                  <span className="mb-auto grid h-12 w-12 place-items-center rounded-full border border-gold/40 bg-midnight/60 text-gold backdrop-blur transition group-hover:bg-gold group-hover:text-midnight"><Icon className="h-5 w-5" /></span>
                  <p className="text-[11px] uppercase tracking-[0.2em] text-gold/90">{c.tagline}</p>
                  <h3 className="mt-2 font-[family-name:var(--font-display)] text-3xl">{c.label}</h3>
                  <p className="mt-2 max-h-0 overflow-hidden text-sm leading-relaxed text-lavender opacity-0 transition-all duration-700 group-hover:max-h-32 group-hover:opacity-100 group-focus-visible:max-h-32 group-focus-visible:opacity-100">{c.blurb}</p>
                  <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-gold">Explore <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5 — Consultation booking process */}
      <section className="relative bg-cosmic-radial py-24 sm:py-32">
        <div className="container-x">
          <SectionHeading eyebrow="Seamless Experience" title="How consultation booking works" lead="A transparent 5-step journey designed for maximum convenience, privacy, and spiritual depth." />
          <div className="mt-16"><BookingSteps /></div>
          <div className="mt-12 text-center" data-reveal><Link href="/book-consultation" className="btn-gold">Book Your Consultation Slot Now <ArrowRight className="h-4 w-4" /></Link></div>
        </div>
      </section>

      {/* 6 — Popular consultation packages */}
      <section className="relative bg-midnight py-24 sm:py-32">
        <div className="container-x">
          <SectionHeading eyebrow="Consultation Packages" title="Transparent pricing, personal attention" lead="Every consultation is conducted personally by Guruji. Choose standard (7–15 days) or urgent (within 24 hours) scheduling." />
          <div className="mt-16 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
            {consultationPackages.map((p) => (
              <article key={p.id} data-reveal className={`card-cosmic flex flex-col p-7 ${p.popular ? "ring-1 ring-gold/60" : ""}`}>
                {p.popular && <span className="absolute -top-3 left-7 rounded-full bg-gold px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-midnight">Most chosen</span>}
                <span className="grid h-11 w-11 place-items-center rounded-full border border-gold/30 text-gold">{p.mode === "video" ? <Video className="h-5 w-5" /> : <Phone className="h-5 w-5" />}</span>
                <h3 className="mt-5 font-[family-name:var(--font-display)] text-2xl">{p.title}</h3>
                <p className="mt-1 text-sm text-lavender">{p.tagline}</p>
                <div className="mt-6 space-y-2 rounded-xl border border-gold/10 bg-midnight/50 p-4">
                  <p className="flex items-baseline justify-between"><span className="text-xs text-lavender">Normal · {p.normalTurnaround}</span><span className="font-[family-name:var(--font-display)] text-2xl text-gold-bright">{inr(p.normalPrice)}</span></p>
                  <p className="flex items-baseline justify-between"><span className="text-xs text-lavender">Urgent · {p.urgentTurnaround}</span><span className="font-[family-name:var(--font-display)] text-xl text-ivory">{inr(p.urgentPrice)}</span></p>
                </div>
                <ul className="mt-6 flex-1 space-y-2.5">
                  {p.features.map((f) => <li key={f} className="flex gap-2 text-sm text-lavender"><Check className="mt-0.5 h-4 w-4 shrink-0 text-gold" />{f}</li>)}
                </ul>
                <Link href={`/book-consultation?mode=online&type=${p.mode}&duration=${p.id.split("-")[1]}`} className={`${p.popular ? "btn-gold" : "btn-ghost"} mt-7 w-full`}>Select & Book</Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 7 — Rishikesh Ashram & Shri Vidya lineage */}
      <section className="relative isolate overflow-hidden py-28 sm:py-40">
        <div className="absolute inset-0 -z-10">
          <Image src="/images/ashram-sanctuary-bg.jpg" alt="" fill sizes="100vw" className="scale-110 object-cover" data-parallax="0.2" />
          <div className="absolute inset-0 bg-gradient-to-r from-midnight via-midnight/85 to-midnight/40" />
        </div>
        <div className="container-x grid items-center gap-14 lg:grid-cols-2">
          <div>
            <p data-reveal className="eyebrow">Rishikesh Ashram · Shri Vidya Parampara</p>
            <h2 data-reveal className="display-lg mt-4">On the banks of <em className="gold-text not-italic">Maa Ganga</em>, an unbroken lineage</h2>
            <p data-reveal className="lead mt-6">Practising at Muni Ki Reti, Rishikesh — where spiritual vibration enhances meditative precision in horoscope readings. Guruji follows the unadulterated Advaita and Vedic traditions, blessed with Shri Vidya Diksha from Jagatguru Shankaracharya Swaroopananda Saraswati.</p>
            <div data-reveal className="mt-10 grid gap-4 sm:grid-cols-2">
              {[["Sacred Guru Parampara", "Shri Vidya Diksha in the Shankaracharya tradition."], ["Parashara & Jaimini", "Classical texts combined with intuitive insight."], ["Havans at Rishikesh", "Personal Gotra Sankalp — online live or in-person."], ["Prasadam to your door", "Energized Raksha and sacred ash dispatched after puja."]].map(([t, d]) => (
                <div key={t} className="rounded-2xl border border-gold/20 bg-midnight/50 p-5 backdrop-blur">
                  <p className="font-[family-name:var(--font-display)] text-xl text-gold-bright">{t}</p>
                  <p className="mt-1 text-sm text-lavender">{d}</p>
                </div>
              ))}
            </div>
            <div data-reveal className="mt-10 flex flex-wrap gap-3">
              <Link href="/services/online-puja" className="btn-gold">Explore Pujas & Havans</Link>
              <Link href="/services/mantra-diksha" className="btn-ghost">Mantra Diksha</Link>
            </div>
          </div>
          <div data-reveal="scale" className="relative mx-auto hidden aspect-square w-full max-w-md lg:block">
            <SacredGeometry className="absolute inset-0 text-gold/40" />
            <Image src="/images/guruji-meditation.png" alt="Guruji seated in meditation" fill sizes="440px" className="object-contain p-10" />
          </div>
        </div>
      </section>

      {/* 8 — Testimonials (existing, verified content only) */}
      <section className="relative bg-ivory-2 py-24 text-ink sm:py-32">
        <div className="container-x">
          <SectionHeading tone="light" eyebrow="Client Experiences" title="Real stories, real transformations" lead="Feedback from individuals, families, and professionals across India and abroad who sought clarity from Astrologer Rajat Thakur." />
          <div className="mt-16 gap-5 md:columns-2 lg:columns-3">
            {testimonials.map((t) => (
              <div key={t.name} data-reveal className="mb-5 break-inside-avoid"><TestimonialCard t={t} /></div>
            ))}
          </div>
        </div>
      </section>

      {/* 9 — Certified gemstones */}
      <section className="relative bg-midnight py-24 sm:py-32">
        <div className="container-x">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
            <SectionHeading align="left" eyebrow="Consecrated Store" title="Certified gemstone collections" lead="100% natural, lab-tested gemstones and Siddh spiritual articles energized in Rishikesh with Vedic mantras." />
            <Link href="/shop?category=gemstones" data-reveal className="btn-ghost shrink-0">Visit Sacred Shop <ArrowRight className="h-4 w-4" /></Link>
          </div>
          <div className="mt-14 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {gemstones.map((p) => <div key={p.slug} data-reveal><ProductCard product={p} /></div>)}
          </div>
        </div>
      </section>

      {/* 10 — Astro Raj Academy */}
      <section className="relative overflow-hidden bg-cosmic-radial py-24 sm:py-32">
        <div className="container-x">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
            <SectionHeading align="left" eyebrow="Astro Raj Vedic Academy" title="Master Vedic science with live mentorship" lead="Practical, authentic certification courses — live interactive batches, certificate of completion and lifetime recording access." />
            <Link href="/courses" data-reveal className="btn-ghost shrink-0"><GraduationCap className="h-4 w-4" />View All {courses.length} Courses</Link>
          </div>
          <div className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {academy.map((c) => <CourseCard key={c.slug} course={c} />)}
          </div>
        </div>
      </section>

      {/* 11 — FAQ */}
      <section className="relative bg-midnight py-24 sm:py-32">
        <div className="container-x grid gap-14 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <SectionHeading align="left" eyebrow="Got Questions?" title="Frequently asked questions" lead="Everything you need to know about our Vedic consultations, Kundli requirements, online pujas, and certified gemstones." />
            <GoldDivider className="mt-10 max-w-xs" />
            <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" data-reveal className="btn-ghost mt-8"><MessageCircle className="h-4 w-4" />Ask Guruji on WhatsApp</a>
          </div>
          <Faq items={faqs} />
        </div>
      </section>
    </>
  );
}
