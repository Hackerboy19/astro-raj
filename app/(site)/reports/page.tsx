import type { Metadata } from "next";
import { FileText, Sparkles } from "lucide-react";
import { PageHero, SectionHeading } from "@/components/ui/primitives";
import { FreeReportForm, PaidReportForm } from "@/components/revenue/ReportForms";
import { reportTypes } from "@/lib/server/content-store";
import { resolvePrice } from "@/lib/server/prices";

export const revalidate = 300;
export const metadata: Metadata = {
  title: "Kundli Reports — Free Janma Kundli PDF & Personal Reports by Rajat Thakur",
  description: "Download your free automated Vedic birth chart (D1, D9, nakshatra, Mahadasha) as a PDF, or order a detailed report prepared personally by Astrologer Rajat Thakur.",
  alternates: { canonical: "/reports" },
};

export default async function ReportsPage() {
  const types = await reportTypes(true);
  const paid = (await Promise.all(types.filter((t) => t.delivery === "expert").map(async (t) => ({ ...t, price: await resolvePrice(`report:${t.code}`, "INR") })))).filter((t) => t.price && t.price.amount > 0);
  return (
    <>
      <PageHero crumbs={[{ label: "Home", href: "/" }, { label: "Kundli Reports" }]} eyebrow="Janma Kundli · Reports" title={<>Your birth chart, <em className="gold-text">beautifully documented</em></>}
        lead="Start with a free automated Kundli PDF — calculated precisely and delivered instantly. For guidance on your life path, marriage or career, order a report written personally by Astrologer Rajat Thakur." image="/images/vedic-janam-kundli.jpg" />
      <section className="bg-midnight pb-20">
        <div className="container-x">
          <div className="card-cosmic p-6 sm:p-10">
            <div className="mb-8 flex items-start gap-4"><span className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-gold/40 text-gold"><FileText className="h-5 w-5" /></span>
              <div><h2 className="display-md">Free Janma Kundli (automated)</h2><p className="mt-2 text-sm text-lavender">{types.find((t) => t.code === "free-kundli")?.summary}</p></div></div>
            <FreeReportForm />
          </div>
        </div>
      </section>
      {paid.length > 0 && (
        <section className="bg-cosmic-radial py-20">
          <div className="container-x">
            <SectionHeading eyebrow="Prepared by Rajat Thakur" title="Personal reports" lead="Each report includes the automated chart appendix plus a written reading by Astrologer Rajat Thakur, delivered securely as a PDF to your email and account." />
            <div className="mt-12 space-y-6">
              {paid.map((t) => (
                <details key={t.code} className="card-cosmic group p-6 sm:p-8" data-reveal>
                  <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-4 [&::-webkit-details-marker]:hidden">
                    <span className="flex items-start gap-4"><Sparkles className="mt-1 h-5 w-5 shrink-0 text-gold" /><span><span className="block font-[family-name:var(--font-display)] text-2xl">{t.name}</span><span className="mt-1 block text-sm text-lavender">{t.summary}</span><span className="mt-1 block text-xs text-gold">{t.turnaround}</span></span></span>
                    <span className="btn-gold">Order this report</span>
                  </summary>
                  <div className="mt-8 border-t border-gold/10 pt-8"><PaidReportForm code={t.code} name={t.name} needsPartner={t.needs_partner} inr={t.price!.amount} /></div>
                </details>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
