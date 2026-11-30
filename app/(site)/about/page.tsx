import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen, Flame, ShieldOff, Waves } from "lucide-react";
import SacredGeometry from "@/components/motion/SacredGeometry";
import Starfield from "@/components/motion/Starfield";
import { SectionHeading, Breadcrumbs } from "@/components/ui/primitives";
import { TestimonialCard } from "@/components/cards/Cards";
import { STATS, testimonials } from "@/lib/content";

export const metadata: Metadata = {
  title: "About Astrologer Rajat Thakur — Shri Vidya Sadhak & Vedic Astrologer, Rishikesh",
  description: "Spiritual mentor, Vedic astrologer and initiated Shri Vidya practitioner. 12+ years, 200,000+ Kundlis analyzed and 10,000+ seekers counselled from the banks of Maa Ganga in Rishikesh.",
  alternates: { canonical: "/about" },
};

const PRINCIPLES = [
  { icon: Flame, title: "Sacred Guru Parampara", text: "Blessed with Shri Vidya Diksha from Jagatguru Shankaracharya Swaroopananda Saraswati, following the unadulterated Advaita and Vedic traditions." },
  { icon: BookOpen, title: "Parashara & Jaimini Foundations", text: "Rooted in classical Brihat Parashara Hora Shastra, Jaimini Upadesha Sutras, and Prashna Marga. Combining mathematical accuracy with intuitive insight." },
  { icon: ShieldOff, title: "Rejection of Fear & False Guarantees", text: "True astrology is an awakening of conscience, not an instrument for inducing anxiety or selling superstitious fear." },
  { icon: Waves, title: "Rishikesh Sanctity", text: "Practicing on the banks of Maa Ganga at Muni Ki Reti, Rishikesh—where spiritual vibration enhances meditative precision in horoscope readings." },
];

export default function AboutPage() {
  return (
    <>
      <section className="relative isolate overflow-hidden bg-cosmic-radial pb-20 pt-32 sm:pt-40">
        <Starfield density={0.00012} />
        <div className="container-x grid items-center gap-12 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "About Guruji" }]} />
            <p className="eyebrow">Shri Vidya Sadhak · Vedic Astrologer</p>
            <h1 className="display-xl mt-4">About Astrologer <em className="gold-text">Rajat Thakur</em></h1>
            <p className="lead mt-6 max-w-xl">Spiritual mentor, Vedic astrologer, and initiated Shri Vidya practitioner dedicated to guiding individuals through life&apos;s karmic cycles with wisdom, dignity, and truth.</p>
          </div>
          <div className="relative mx-auto aspect-[4/5] w-full max-w-md">
            <SacredGeometry className="absolute inset-0 text-gold/35" />
            <Image src="/images/guruji-meditation.png" alt="Astrologer Rajat Thakur seated in meditation with sacred texts" fill priority sizes="(min-width:1024px) 440px, 90vw" className="object-contain object-bottom" />
          </div>
        </div>
      </section>

      <section className="bg-ivory py-24 text-ink">
        <div className="container-x grid gap-14 lg:grid-cols-[0.9fr_1.1fr]">
          <div data-reveal className="frame-gold relative aspect-[5/6] overflow-hidden rounded-[2rem]">
            <Image src="/images/astrologer-rajat-study-portrait.jpg" alt="Astrologer Rajat Thakur in his study" fill sizes="(min-width:1024px) 45vw, 100vw" className="object-cover" data-parallax="0.08" />
          </div>
          <div className="space-y-5 text-[15px] leading-relaxed text-ink/80">
            <p data-reveal className="eyebrow text-gold-deep">The journey</p>
            <h2 data-reveal className="display-lg text-ink">From Uttarakhand to the Shri Vidya path</h2>
            <p data-reveal>From an early age in Uttarakhand, Guruji was drawn to the eternal rhythms of the cosmos and the sacred geometry of the Tantras. He pursued rigorous classical study under traditional pandits and was formally initiated into the exalted path of Shri Vidya Upasana by Jagatguru Shankaracharya Swaroopananda Saraswati.</p>
            <p data-reveal>Over the past 12+ years, Guruji has personally analyzed over 200,000 Janma Kundlis and counseled more than 10,000 seekers from India, the United States, Europe, Australia, and the Middle East.</p>
            <div data-reveal className="grid grid-cols-2 gap-3 pt-4 sm:grid-cols-4">
              {STATS.map((s) => (
                <div key={s.label} className="rounded-2xl border border-gold-deep/25 bg-white/60 p-4 text-center">
                  <p className="font-[family-name:var(--font-display)] text-3xl text-gold-deep"><span data-count={s.value} data-suffix={s.suffix}>{s.value.toLocaleString("en-US")}{s.suffix}</span></p>
                  <p className="mt-1 text-[11px] leading-tight text-ink/70">{s.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="bg-midnight py-24">
        <div className="container-x">
          <SectionHeading eyebrow="Core principles & philosophy" title="What sets Astro Raj apart" lead="In an era of superficial and fear-based predictions." />
          <div className="mt-14 grid gap-5 md:grid-cols-2">
            {PRINCIPLES.map((p) => (
              <div key={p.title} data-reveal className="card-cosmic flex gap-5 p-7">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-gold/40 text-gold"><p.icon className="h-5 w-5" /></span>
                <div><h3 className="font-[family-name:var(--font-display)] text-2xl">{p.title}</h3><p className="mt-2 text-sm leading-relaxed text-lavender">{p.text}</p></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="relative isolate overflow-hidden py-24">
        <Image src="/images/hero-bg-temple.jpg" alt="" fill sizes="100vw" className="-z-10 object-cover" data-parallax="0.18" />
        <div className="absolute inset-0 -z-10 bg-midnight/85" />
        <div className="container-x max-w-3xl text-center">
          <p data-reveal className="eyebrow">How Guruji approaches each consultation</p>
          <p data-reveal className="mt-6 font-[family-name:var(--font-display)] text-3xl leading-snug sm:text-4xl">Before your session begins, Guruji studies your Janma Kundli, Navamsha (D9), Dashamsha (D10), and current operative Mahadasha to formulate specific insights without rushing.</p>
          <p data-reveal className="mt-6 text-lavender">You are encouraged to speak openly in a confidential environment. No judgment is passed on personal, emotional, or financial dilemmas. Remedies emphasize daily mantras, mindful action, charitable acts, fasting when appropriate, and only certified gemstones if the planet is a true functional benefic.</p>
          <Link data-reveal href="/book-consultation" className="btn-gold mt-10">Book a Consultation <ArrowRight className="h-4 w-4" /></Link>
        </div>
      </section>

      <section className="bg-ivory-2 py-24 text-ink">
        <div className="container-x">
          <SectionHeading tone="light" eyebrow="What our clients say" title="Real feedback from seekers" />
          <div className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-3">{testimonials.map((t) => <div key={t.name} data-reveal><TestimonialCard t={t} /></div>)}</div>
        </div>
      </section>
    </>
  );
}
