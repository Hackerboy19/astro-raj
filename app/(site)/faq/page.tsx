import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, MessageCircle } from "lucide-react";
import Faq from "@/components/ui/Faq";
import { PageHero } from "@/components/ui/primitives";
import { faqs, whatsappLink } from "@/lib/content";

export const metadata: Metadata = {
  title: "FAQs — Consultations, Kundli, Pooja, Gemstones & Payments",
  description: "Answers about consultations with Astrologer Rajat Thakur: birth details needed, audio and video sessions, standard and urgent appointments, online pooja, gemstone certification, payments and rescheduling.",
  alternates: { canonical: "/faq" },
};

export default function FaqPage() {
  return (
    <>
      <PageHero crumbs={[{ label: "Home", href: "/" }, { label: "FAQs" }]} eyebrow="Help & policies"
        title={<>Frequently asked <em className="gold-text">questions</em></>}
        lead="Everything about booking and attending a consultation with Astrologer Rajat Thakur, online poojas, gemstones, payments and rescheduling." />
      <section className="py-20 sm:py-28">
        <div className="container-x grid gap-12 lg:grid-cols-[1.4fr_0.6fr]">
          <div>
            <h2 className="sr-only">Questions and answers</h2>
            <Faq items={faqs} />
          </div>
          <aside className="space-y-4 lg:sticky lg:top-28 lg:self-start">
            <div className="card-cosmic p-6">
              <p className="font-[family-name:var(--font-display)] text-2xl">Still have a question?</p>
              <p className="mt-2 text-sm text-lavender">Message Rajat Thakur&apos;s team on WhatsApp or book a consultation directly.</p>
              <div className="mt-5 flex flex-col gap-2">
                <Link href="/book-consultation" className="btn-gold">Book Consultation <ArrowRight className="h-4 w-4" /></Link>
                <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className="btn-ghost"><MessageCircle className="h-4 w-4" />WhatsApp</a>
              </div>
            </div>
            <div className="card-cosmic p-6 text-sm">
              <p className="mb-2 font-semibold">Policies</p>
              <ul className="space-y-1.5 text-lavender">
                {[["Refund & Cancellation", "/refund-policy"], ["Terms & Conditions", "/terms-and-conditions"], ["Privacy Policy", "/privacy-policy"], ["Disclaimer", "/disclaimer"]].map(([l, h]) => <li key={h}><Link href={h} className="link-u hover:text-gold">{l}</Link></li>)}
              </ul>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
