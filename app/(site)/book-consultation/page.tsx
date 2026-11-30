import type { Metadata } from "next";
import { Suspense } from "react";
import BookingEngine from "@/components/booking/BookingEngine";
import { PageHero } from "@/components/ui/primitives";
import Faq from "@/components/ui/Faq";
import { faqs, isConsultationService, pricingMatrix, services, site, whatsappLink } from "@/lib/content";

export const metadata: Metadata = {
  title: "Book Astrology Consultation | Astrologer Rajat Thakur",
  description: "Book a private audio or HD video consultation with Astrologer Rajat Thakur. 15 or 30 minutes, normal (7–15 days) or urgent (within 24 hours), secure Razorpay payment.",
  alternates: { canonical: "/book-consultation" },
};

export default function BookConsultationPage() {
  const svc = services
    .filter((s) => isConsultationService(s) && s.priceStartingFrom === pricingMatrix[0].price)
    .map((s) => ({ slug: s.slug, title: s.title, categoryId: s.categoryId, consult: true }))
    .concat(services.filter((s) => !(isConsultationService(s) && s.priceStartingFrom === pricingMatrix[0].price)).map((s) => ({ slug: s.slug, title: s.title, categoryId: s.categoryId, consult: false })));
  return (
    <>
      <PageHero
        crumbs={[{ label: "Home", href: "/" }, { label: "Book Consultation" }]}
        eyebrow="Private 1-on-1 guidance"
        title={<>Book your consultation with <em className="gold-text">Rajat Thakur</em></>}
        lead="Audio or HD video • 15 or 30 minutes • Normal or 24-hour urgent turnaround • 100% confidential. Rajat Thakur personally studies your Janma Kundli, Navamsha and Mahadasha before connecting with you."
      />
      <section className="relative bg-midnight pb-24">
        <div className="container-x -mt-6">
          <Suspense fallback={<div className="card-cosmic h-[560px] animate-pulse" />}>
            <BookingEngine services={svc} pricing={pricingMatrix} whatsapp={whatsappLink()} phone={site.phone} />
          </Suspense>
        </div>
      </section>
      <section className="bg-cosmic-radial py-20">
        <div className="container-x max-w-4xl">
          <h2 className="display-md mb-8 text-center">Before you book</h2>
          <Faq items={faqs.filter((f) => /consultation|Normal|reschedule|payment|Kundli/i.test(f.question))} />
        </div>
      </section>
    </>
  );
}
