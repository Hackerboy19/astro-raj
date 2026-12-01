import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen, Flame, ShieldOff, Waves } from "lucide-react";
import { SectionHeading, Breadcrumbs } from "@/components/ui/primitives";
import { TestimonialCard } from "@/components/cards/Cards";
import { siteTestimonials } from "@/lib/server/content-store";
import SplitText from "@/components/motion/SplitText";
import Mandala from "@/components/motion/Mandala";
import Ornament from "@/components/motion/Ornament";

export const metadata: Metadata = {
  title: "About Astrologer Rajat Thakur — Shri Vidya Sadhak & Vedic Astrologer, Rishikesh",
  description: "Spiritual mentor, Vedic astrologer and initiated Shri Vidya practitioner offering personal, non-fear-based guidance from the banks of Maa Ganga at Muni Ki Reti, Rishikesh.",
  alternates: { canonical: "/about" },
};

const PRINCIPLES = [
  { icon: Flame, title: "Sacred Guru Parampara", text: "Blessed with Shri Vidya Diksha from Jagatguru Shankaracharya Swaroopananda Saraswati, following the unadulterated Advaita and Vedic traditions." },
  { icon: BookOpen, title: "Parashara & Jaimini Foundations", text: "Rooted in classical Brihat Parashara Hora Shastra, Jaimini Upadesha Sutras, and Prashna Marga. Combining mathematical accuracy with intuitive insight." },
  { icon: ShieldOff, title: "Rejection of Fear & False Guarantees", text: "True astrology is an awakening of conscience, not an instrument for inducing anxiety or selling superstitious fear." },
  { icon: Waves, title: "Rishikesh Sanctity", text: "Practicing on the banks of Maa Ganga at Muni Ki Reti, Rishikesh—where spiritual vibration enhances meditative precision in horoscope readings." },
];

export const revalidate = 300;

export default async function AboutPage() {
  const testimonials = await siteTestimonials();
  return (
    <>
      <section className="paper relative isolate overflow-hidden bg-cosmic-radial pb-20 pt-32 sm:pt-40">
        <Mandala className="pointer-events-none absolute -right-48 top-0 -z-10 h-[760px] w-[760px] text-gold-deep/[0.12]" />
        <div className="container-x grid items-center gap-12 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "About Rajat Thakur" }]} />
            <p className="eyebrow">Shri Vidya Sadhak · Vedic Astrologer</p>
            <SplitText as="h1" mode="hero" delay={0.1} className="display-xl mt-4" segments={["About Astrologer", { text: "Rajat Thakur", className: "gold-text", as: "em" }]} />
            <p className="lead mt-6 max-w-xl rise-in" style={{ animationDelay: "0.45s" }}>Spiritual mentor, Vedic astrologer, and initiated Shri Vidya practitioner dedicated to guiding individuals through life&apos;s karmic cycles with wisdom, dignity, and truth.</p>
          </div>
          <div className="relative mx-auto aspect-[4/5] w-full max-w-md">
            <div aria-hidden className="absolute inset-x-6 bottom-0 top-10 rounded-t-[999px] bg-sand fade-in" />
            <div aria-hidden className="absolute inset-x-2 bottom-4 top-4 rounded-t-[999px] border border-gold-deep/30 fade-in" style={{ animationDelay: "0.4s" }} />
            <Image src="/images/guruji-meditation.png" alt="Astrologer Rajat Thakur seated in meditation with sacred texts" fill priority sizes="(min-width:1024px) 440px, 90vw" className="portrait-settle object-contain object-bottom" />
          </div>
        </div>
      </section>

      <section className="bg-sand py-24 text-ink">
        <div className="container-x grid gap-14 lg:grid-cols-[0.9fr_1.1fr]">
          <div data-mask className="frame-gold relative aspect-[5/6] overflow-hidden rounded-[2rem] lg:sticky lg:top-28">
            <div className="absolute inset-[-6%_0]" data-parallax="0.1">
              <Image src="/images/astrologer-rajat-study-portrait.jpg" alt="Astrologer Rajat Thakur in his study" fill sizes="(min-width:1024px) 45vw, 100vw" className="object-cover" />
            </div>
          </div>
          <div className="space-y-5 text-[15px] leading-relaxed text-lavender">
            <p data-reveal className="eyebrow text-gold-deep">The journey</p>
            <SplitText className="display-lg text-ink" segments={["From Uttarakhand to the", { text: "Shri Vidya path", className: "gold-text", as: "em" }]} />
            <Ornament />
            <p data-reveal>From an early age in Uttarakhand, Rajat Thakur was drawn to the eternal rhythms of the cosmos and the sacred geometry of the Tantras. He pursued rigorous classical study under traditional pandits and was formally initiated into the exalted path of Shri Vidya Upasana by Jagatguru Shankaracharya Swaroopananda Saraswati.</p>
            <blockquote data-reveal="left" className="my-8 border-l-2 border-terracotta/50 pl-6 font-[family-name:var(--font-display)] text-3xl italic leading-snug text-ink">
              “True astrology is an awakening of conscience, not an instrument for inducing anxiety.”
            </blockquote>
            <ol data-stagger="0.12" className="relative space-y-5 border-l border-line pl-6">
              {[["Uttarakhand", "Early study of Jyotish and the Tantras under traditional pandits."], ["Shri Vidya Diksha", "Initiation from Jagatguru Shankaracharya Swaroopananda Saraswati."], ["Muni Ki Reti, Rishikesh", "Personal practice on the banks of Maa Ganga — consultations, poojas and Mantra Diksha."]].map(([t, d]) => (
                <li key={t} className="relative">
                  <span aria-hidden className="absolute -left-[31px] top-1.5 h-2.5 w-2.5 rotate-45 border border-terracotta bg-card" />
                  <p className="font-[family-name:var(--font-display)] text-xl text-ink">{t}</p>
                  <p className="text-sm">{d}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="bg-midnight py-24">
        <div className="container-x">
          <SectionHeading eyebrow="Core principles & philosophy" title="What sets Astro Raj apart" lead="In an era of superficial and fear-based predictions." />
          <div data-stagger className="mt-14 grid gap-5 md:grid-cols-2">
            {PRINCIPLES.map((p) => (
              <div key={p.title} className="group card-cosmic flex gap-5 p-7 transition-[transform,border-color,box-shadow] duration-[400ms] hover:-translate-y-1 hover:border-gold/35 hover:shadow-[var(--shadow-glow)]">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-line bg-sand text-gold transition-colors duration-300 group-hover:bg-terracotta group-hover:text-card"><p.icon className="h-5 w-5" /></span>
                <div><h3 className="font-[family-name:var(--font-display)] text-2xl">{p.title}</h3><p className="mt-2 text-sm leading-relaxed text-lavender">{p.text}</p></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="relative isolate overflow-hidden py-24">
        <div className="absolute inset-[-10%_0] -z-10" data-parallax="0.16"><Image src="/images/hero-bg-temple.jpg" alt="" fill sizes="100vw" className="object-cover" /></div>
        <div className="absolute inset-0 -z-10 bg-cream/88" />
        <div className="container-x max-w-3xl text-center">
          <p data-reveal className="eyebrow">How Rajat Thakur approaches each consultation</p>
          <p data-reveal className="mt-6 font-[family-name:var(--font-display)] text-3xl leading-snug sm:text-4xl">Before your session begins, Rajat Thakur studies your Janma Kundli, Navamsha (D9), Dashamsha (D10), and current operative Mahadasha to formulate specific insights without rushing.</p>
          <p data-reveal className="mt-6 text-lavender">You are encouraged to speak openly in a confidential environment. No judgment is passed on personal, emotional, or financial dilemmas. Remedies emphasize daily mantras, mindful action, charitable acts, fasting when appropriate, and only certified gemstones if the planet is a true functional benefic.</p>
          <Link data-reveal href="/book-consultation" className="btn-gold mt-10">Book a Consultation <ArrowRight className="h-4 w-4" /></Link>
        </div>
      </section>

      <section className="bg-sand py-24 text-ink">
        <div className="container-x">
          <SectionHeading tone="light" eyebrow="What our clients say" title="Real feedback from seekers" />
          <div data-stagger className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-3">{testimonials.map((t) => <div key={t.name}><TestimonialCard t={t} /></div>)}</div>
        </div>
      </section>
    </>
  );
}
