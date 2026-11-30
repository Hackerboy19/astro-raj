import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import KundliTool from "@/components/kundli/KundliTool";
import NorthIndianChart from "@/components/kundli/NorthIndianChart";
import { PageHero, SectionHeading } from "@/components/ui/primitives";
import { ServiceCard } from "@/components/cards/Cards";
import { getService, pages } from "@/lib/content";

export const metadata: Metadata = {
  title: "Kundli Analysis & Birth Chart Reading | Astrologer Rajat Thakur",
  description: "Generate your free Vedic birth chart (D1 & D9, Lahiri) and book an in-depth Kundli analysis with Astrologer Rajat Thakur — career, marriage, wealth, health and dosha guidance without fear.",
  alternates: { canonical: "/kundli" },
};

export default function KundliPage() {
  const text = pages["/kundli"]?.text ?? "";
  // Pull the published "What your Kundli reveals" & "Doshas" sections from the original page copy.
  const sections: { h: string; p: string }[] = [];
  const lines = text.split("\n");
  for (let i = 0; i < lines.length; i++) if (lines[i].startsWith("### ") && lines[i + 1] && !lines[i + 1].startsWith("#")) sections.push({ h: lines[i].slice(4), p: lines[i + 1] });
  const reveals = sections.slice(0, 4), doshas = sections.slice(4, 8);
  const related = ["kundli-analysis", "personal-consultation", "marriage-relationship-consultation"].map(getService).filter(Boolean);

  return (
    <>
      <PageHero crumbs={[{ label: "Home", href: "/" }, { label: "Kundli" }]} eyebrow="Janma Kundli · Birth Chart"
        title={<>Vedic Kundli Analysis & <em className="gold-text">Life Blueprint</em></>}
        lead="Your Janma Kundli is the celestial screenshot of the heavens at the exact moment you took your first breath. Generate your chart below, then let Astrologer Rajat Thakur decipher your karmic strengths, challenges and timeline opportunities with compassion and exactitude." image="/images/vedic-janam-kundli.jpg" />

      <section className="relative bg-midnight pb-24">
        <div className="container-x -mt-4"><KundliTool /></div>
      </section>

      <section className="relative overflow-hidden bg-cosmic-radial py-24">
        <div className="container-x grid items-center gap-14 lg:grid-cols-[1fr_0.8fr]">
          <div>
            <SectionHeading align="left" eyebrow="What your Kundli reveals" title="Every house governs a dimension of life" />
            <div className="mt-10 grid gap-4 sm:grid-cols-2">
              {reveals.map((s) => (
                <div key={s.h} data-reveal className="card-cosmic p-6"><h3 className="font-[family-name:var(--font-display)] text-xl text-gold-bright">{s.h}</h3><p className="mt-2 text-sm leading-relaxed text-lavender">{s.p}</p></div>
              ))}
            </div>
          </div>
          <div data-reveal="scale" className="mx-auto w-full max-w-md opacity-90"><NorthIndianChart title="Chart frame illustration" /></div>
        </div>
      </section>

      <section className="bg-ivory py-24 text-ink">
        <div className="container-x">
          <SectionHeading tone="light" eyebrow="No fear, only understanding" title="Demystifying common planetary doshas" lead="Astrologer Rajat Thakur rejects commercial fear tactics. Here is how ancient texts actually approach planetary afflictions." />
          <div className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {doshas.map((s) => (
              <div key={s.h} data-reveal className="rounded-[var(--radius-card)] border border-gold-deep/25 bg-white/70 p-6"><h3 className="font-[family-name:var(--font-display)] text-2xl">{s.h}</h3><p className="mt-2 text-sm leading-relaxed text-ink/70">{s.p}</p></div>
            ))}
          </div>
          <div data-reveal className="mt-14 flex flex-col items-center gap-5 rounded-[var(--radius-card)] bg-midnight p-8 text-center text-ivory sm:p-12">
            <Image src="/images/logo/logo-dark.png" alt="" width={1018} height={260} className="h-10 w-auto" />
            <p className="max-w-2xl font-[family-name:var(--font-display)] text-3xl">To begin your reading: exact date of birth, accurate time of birth (AM/PM), and city / country of birth.</p>
            <Link href="/book-consultation?service=kundli-analysis&mode=online" className="btn-gold">Book In-depth Kundli Analysis <ArrowRight className="h-4 w-4" /></Link>
          </div>
        </div>
      </section>

      <section className="bg-midnight py-24">
        <div className="container-x">
          <SectionHeading eyebrow="Personal readings" title="Consultations built on your chart" />
          <div className="mt-14 grid gap-5 md:grid-cols-3">{related.map((s) => <ServiceCard key={s!.slug} service={s!} />)}</div>
        </div>
      </section>
    </>
  );
}
