import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PageHero, SectionHeading } from "@/components/ui/primitives";
import { ServiceCard } from "@/components/cards/Cards";
import { CATEGORY_PAGES, servicesInCategory } from "@/lib/content";

export const metadata: Metadata = {
  title: "Vedic Services — Astrology, Vastu, Pooja, Mantra Diksha, Ayurveda & Gemstones",
  description: "Explore all spiritual services by Astrologer Rajat Thakur: personal astrology consultations, Vastu, Rishikesh havans, Mantra Diksha, Ayurveda and certified gemstone guidance.",
  alternates: { canonical: "/services" },
};

export default function ServicesPage() {
  return (
    <>
      <PageHero crumbs={[{ label: "Home", href: "/" }, { label: "Services" }]} eyebrow="Sacred Offerings"
        title={<>Services for every <em className="gold-text">chapter of life</em></>}
        lead="Every consultation and puja is conducted personally under strict Vedic tenets, with transparent pricing and online or in-person options." image="/images/hero-bg-temple.jpg">
        <nav aria-label="Service categories" className="mt-10 flex flex-wrap gap-2">
          {CATEGORY_PAGES.map((c) => <a key={c.id} href={`#${c.id}`} className="chip hover:border-gold">{c.navLabel}</a>)}
        </nav>
      </PageHero>
      {CATEGORY_PAGES.map((c, i) => {
        const list = servicesInCategory(c.id);
        return (
          <section key={c.id} id={c.id} className={`scroll-mt-24 py-20 sm:py-24 ${i % 2 ? "bg-cosmic-radial" : "bg-midnight"}`}>
            <div className="container-x">
              <div className="grid items-end gap-8 lg:grid-cols-[1fr_auto]">
                <div className="flex items-center gap-6">
                  <span className="relative hidden h-24 w-24 shrink-0 overflow-hidden rounded-2xl border border-gold/25 sm:block"><Image src={c.image} alt="" fill sizes="96px" className="object-cover" /></span>
                  <SectionHeading align="left" eyebrow={c.tagline} title={c.label} lead={c.blurb} />
                </div>
                <Link href={`/services/${c.slug}`} data-reveal className="btn-ghost shrink-0">Explore {c.navLabel}<ArrowRight className="h-4 w-4" /></Link>
              </div>
              <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{list.map((s) => <ServiceCard key={s.slug} service={s} />)}</div>
            </div>
          </section>
        );
      })}
    </>
  );
}
