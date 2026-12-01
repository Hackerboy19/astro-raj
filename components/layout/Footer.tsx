import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Mail, MapPin, MessageCircle, Phone, Clock } from "lucide-react";
import Ornament from "@/components/motion/Ornament";
import { site, CATEGORY_PAGES, SERVICE_NAMES, whatsappLink } from "@/lib/content";

export default function Footer({ hasMembership = false }: { hasMembership?: boolean }) {
  const year = new Date().getFullYear();
  return (
    <footer className="paper relative overflow-hidden border-t border-line bg-sand pb-20 sm:pb-0">
      <div className="container-x relative py-16 sm:py-20">
        <Ornament width={260} className="mb-12" />
        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1.1fr_1.2fr]">
          <div data-reveal>
            <Image src="/images/logo/logo-saffron.png" alt="Astro Raj – Astrologer Rajat Thakur" width={1056} height={260} className="h-12 w-auto" />
            <p className="mt-5 text-sm leading-relaxed text-lavender">
              Astro Raj is the personal Vedic astrology and spiritual guidance practice of Astrologer Rajat Thakur — Kundli consultations, Vastu, poojas, Mantra Diksha and certified gemstones, rooted in the Shri Vidya tradition and offered with compassionate, non-fear-based guidance.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              <Link href="/book-consultation" className="btn-gold px-5 py-2.5 text-xs">Book Consultation <ArrowRight className="h-3.5 w-3.5" /></Link>
              <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className="btn-ghost px-5 py-2.5 text-xs"><MessageCircle className="h-3.5 w-3.5" />WhatsApp</a>
            </div>
            <p className="mt-5 flex gap-2 text-sm text-lavender"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold" />{site.address}</p>
            <p className="mt-3 text-xs text-gold">Shri Vidya Diksha from Jagatguru Shankaracharya Swaroopananda Saraswati</p>
          </div>

          <div data-reveal>
            <p className="eyebrow mb-5">Explore</p>
            <ul className="space-y-2.5 text-sm">
              {[
                ["About Rajat Thakur", "/about"], ["Book a Consultation", "/book-consultation"], ["Free Kundli Calculator", "/kundli"],
                ["Sacred Store", "/shop"], ["Astro Raj Academy", "/courses"], ["Kundli Reports (Free & Expert)", "/reports"],
                ...(hasMembership ? [["Membership", "/membership"]] : []), ["My Account & Courses", "/account"], ["FAQs", "/faq"], ["Contact & Directions", "/contact"],
              ].map(([l, h]) => <li key={h}><Link href={h} className="link-u text-lavender transition hover:text-gold">{l}</Link></li>)}
            </ul>
          </div>

          <div data-reveal>
            <p className="eyebrow mb-5">Vedic Services</p>
            <ul className="space-y-2.5 text-sm">
              {CATEGORY_PAGES.filter((c) => c.id !== "gemstones").map((c) => <li key={c.slug}><Link href={`/services/${c.slug}`} className="link-u text-lavender transition hover:text-gold">{SERVICE_NAMES[c.id]}</Link></li>)}
              <li><Link href="/book-consultation?mode=offline" className="link-u text-lavender transition hover:text-gold">Book Offline Consultation (Office / On-Site)</Link></li>
            </ul>
          </div>

          <div data-reveal>
            <p className="eyebrow mb-5">Contact</p>
            <ul className="space-y-3 text-sm">
              <li><a href={`tel:${site.cleanPhone}`} className="flex items-center gap-2 text-ivory hover:text-gold"><Phone className="h-4 w-4 text-gold" />{site.phone}</a></li>
              <li><a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-ivory hover:text-gold"><MessageCircle className="h-4 w-4 text-gold" />WhatsApp Consultation</a></li>
              <li><a href={`mailto:${site.email}`} className="flex items-center gap-2 text-ivory hover:text-gold"><Mail className="h-4 w-4 text-gold" />{site.email}</a></li>
              <li className="flex gap-2 text-lavender"><Clock className="mt-0.5 h-4 w-4 shrink-0 text-gold" /><span>Consultation timings:<br />{site.officeHours}</span></li>
            </ul>
          </div>
        </div>

        <div data-reveal className="mt-14 rounded-2xl border border-line bg-card p-5 text-xs leading-relaxed text-lavender">
          <p className="mb-1 font-semibold uppercase tracking-[0.16em] text-gold">Ethical Astrology & Guidance Commitment</p>
          Astrology and Vedic rituals provide spiritual perspectives, self-awareness, and time-honored traditional remedies. They are not intended as substitutes for qualified medical diagnosis, psychological counseling, or licensed financial/legal advisory services. Astrologer Rajat Thakur strictly upholds authentic Vedic methodologies and rejects fear-based predictions or guaranteed instant miracles.
        </div>

        <ul data-reveal className="mt-8 grid gap-3 text-xs text-lavender sm:grid-cols-2 lg:grid-cols-4">
          {["Payments secured by Razorpay", "Birth details kept strictly confidential", "Consultations 9 AM – 8 PM IST, daily", "Ashram in Rishikesh, Uttarakhand"].map((t) => (
            <li key={t} className="flex items-center gap-2 rounded-full border border-line bg-card px-4 py-2.5"><span className="h-1.5 w-1.5 rounded-full bg-gold" />{t}</li>
          ))}
        </ul>

        <div className="mt-8 flex flex-col items-center justify-between gap-4 border-t border-gold/10 pt-6 text-xs text-lavender md:flex-row">
          <p>© {year} Astro Raj (Astrologer Rajat Thakur). All rights reserved.</p>
          <ul className="flex flex-wrap justify-center gap-x-5 gap-y-2">
            {[["Privacy Policy", "/privacy-policy"], ["Terms & Conditions", "/terms-and-conditions"], ["Refund & Cancellation", "/refund-policy"], ["Disclaimer", "/disclaimer"]].map(([l, h]) => (
              <li key={h}><Link href={h} className="link-u hover:text-gold">{l}</Link></li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
