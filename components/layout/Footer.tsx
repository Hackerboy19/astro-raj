import Image from "next/image";
import Link from "next/link";
import { Mail, MapPin, MessageCircle, Phone, Clock } from "lucide-react";
import { site, CATEGORY_PAGES, whatsappLink } from "@/lib/content";
import SacredGeometry from "@/components/motion/SacredGeometry";

export default function Footer({ hasMembership = false }: { hasMembership?: boolean }) {
  const year = new Date().getFullYear();
  return (
    <footer className="pb-20 sm:pb-0 relative overflow-hidden border-t border-gold/15 bg-midnight">
      <SacredGeometry spin="slower" className="pointer-events-none absolute -right-40 -top-40 h-[560px] w-[560px] text-gold/[0.07]" />
      <div className="container-x relative py-16 sm:py-20">
        {/* CTA band */}
        <div data-reveal className="card-cosmic mb-16 flex flex-col items-start justify-between gap-6 overflow-hidden p-8 sm:p-10 md:flex-row md:items-center">
          <div>
            <p className="eyebrow">ॐ Begin with clarity</p>
            <p className="mt-3 max-w-xl font-[family-name:var(--font-display)] text-3xl leading-tight sm:text-4xl">Ready to find clarity in your life&apos;s journey?</p>
            <p className="mt-3 max-w-xl text-sm text-lavender">Sincere, non-fear-based Vedic guidance — audio & video call options, normal & 24h urgent turnaround, 100% confidential.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/book-consultation" className="btn-gold">Book a Consultation</Link>
            <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className="btn-ghost"><MessageCircle className="h-4 w-4" />WhatsApp Guruji</a>
          </div>
        </div>

        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1.1fr_1.2fr]">
          <div data-reveal>
            <Image src="/images/logo/logo-dark.png" alt="Astro Raj – Astrologer Rajat Thakur" width={1018} height={260} className="h-12 w-auto" />
            <p className="mt-5 text-sm leading-relaxed text-lavender">
              Authentic Vedic Astrology, Kundli Analysis, Sacred Online Pujas, and Certified Gemstones rooted in traditional Shri Vidya Upasana. Preserving ancient spiritual science with transparent, compassionate, and non-fear-based guidance.
            </p>
            <p className="mt-5 flex gap-2 text-sm text-lavender"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold" />{site.address}</p>
            <p className="mt-3 text-xs text-gold/80">Shri Vidya Diksha from Jagatguru Shankaracharya Swaroopananda Saraswati</p>
          </div>

          <div data-reveal>
            <p className="eyebrow mb-5">Quick Links</p>
            <ul className="space-y-2.5 text-sm">
              {[
                ["About Astrologer Rajat Thakur", "/about"], ["Kundli & Birth Chart Analysis", "/kundli"], ["Book Live Consultation", "/book-consultation"],
                ["Consecrated Gemstones & Shop", "/shop"], ["Vedic & Vastu Courses", "/courses"], ["Kundli Reports (Free & Expert)", "/reports"],
                ...(hasMembership ? [["Membership", "/membership"]] : []), ["My Account & Courses", "/account"], ["Contact & Directions", "/contact"],
              ].map(([l, h]) => <li key={h}><Link href={h} className="text-lavender transition hover:text-gold">{l}</Link></li>)}
            </ul>
          </div>

          <div data-reveal>
            <p className="eyebrow mb-5">Vedic Services</p>
            <ul className="space-y-2.5 text-sm">
              {CATEGORY_PAGES.map((c) => <li key={c.slug}><Link href={`/services/${c.slug}`} className="text-lavender transition hover:text-gold">{c.label}</Link></li>)}
              <li><Link href="/book-consultation?mode=offline" className="text-lavender transition hover:text-gold">Book Offline Consultation (Office / On-Site)</Link></li>
            </ul>
          </div>

          <div data-reveal>
            <p className="eyebrow mb-5">Direct Connect</p>
            <ul className="space-y-3 text-sm">
              <li><a href={`tel:${site.cleanPhone}`} className="flex items-center gap-2 text-ivory hover:text-gold"><Phone className="h-4 w-4 text-gold" />{site.phone}</a></li>
              <li><a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-ivory hover:text-gold"><MessageCircle className="h-4 w-4 text-gold" />WhatsApp Consultation</a></li>
              <li><a href={`mailto:${site.email}`} className="flex items-center gap-2 text-ivory hover:text-gold"><Mail className="h-4 w-4 text-gold" />{site.email}</a></li>
              <li className="flex gap-2 text-lavender"><Clock className="mt-0.5 h-4 w-4 shrink-0 text-gold" /><span>Consultation timings:<br />{site.officeHours}</span></li>
            </ul>
          </div>
        </div>

        <div data-reveal className="mt-14 rounded-2xl border border-gold/10 bg-cosmic/40 p-5 text-xs leading-relaxed text-lavender/85">
          <p className="mb-1 font-semibold uppercase tracking-[0.16em] text-gold/90">Ethical Astrology & Guidance Commitment</p>
          Astrology and Vedic rituals provide spiritual perspectives, self-awareness, and time-honored traditional remedies. They are not intended as substitutes for qualified medical diagnosis, psychological counseling, or licensed financial/legal advisory services. Astrologer Rajat Thakur strictly upholds authentic Vedic methodologies and rejects fear-based predictions or guaranteed instant miracles.
        </div>

        <ul data-reveal className="mt-8 grid gap-3 text-xs text-lavender sm:grid-cols-2 lg:grid-cols-4">
          {["Payments secured by Razorpay", "Birth details kept strictly confidential", "Consultations 9 AM – 8 PM IST, daily", "Ashram in Rishikesh, Uttarakhand"].map((t) => (
            <li key={t} className="flex items-center gap-2 rounded-full border border-gold/10 px-4 py-2.5"><span className="h-1.5 w-1.5 rounded-full bg-gold" />{t}</li>
          ))}
        </ul>

        <div className="mt-8 flex flex-col items-center justify-between gap-4 border-t border-gold/10 pt-6 text-xs text-lavender/80 md:flex-row">
          <p>© {year} Astro Raj (Astrologer Rajat Thakur). All rights reserved.</p>
          <ul className="flex flex-wrap justify-center gap-x-5 gap-y-2">
            {[["Privacy Policy", "/privacy-policy"], ["Terms & Conditions", "/terms-and-conditions"], ["Refund & Cancellation", "/refund-policy"], ["Disclaimer", "/disclaimer"]].map(([l, h]) => (
              <li key={h}><Link href={h} className="hover:text-gold">{l}</Link></li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
