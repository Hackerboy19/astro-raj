import { Plus } from "lucide-react";
import type { FAQ } from "@/lib/content";

/** Accessible, zero-JS accordion (details/summary) + FAQPage structured data. */
export default function Faq({ items, tone = "dark", schema = true }: { items: FAQ[]; tone?: "dark" | "light"; schema?: boolean }) {
  const jsonLd = {
    "@context": "https://schema.org", "@type": "FAQPage",
    mainEntity: items.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })),
  };
  return (
    <div className="space-y-3">
      {items.map((f, i) => (
        <details key={i} data-reveal open={i === 0}
          className={`group rounded-2xl border transition-colors ${tone === "dark" ? "border-gold/15 bg-cosmic/50 open:border-gold/40 open:bg-cosmic" : "border-ink/10 bg-white/60 open:border-gold-deep/40"}`}>
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 sm:p-6 [&::-webkit-details-marker]:hidden">
            <span className={`font-[family-name:var(--font-display)] text-lg leading-snug sm:text-xl ${tone === "dark" ? "text-ivory" : "text-ink"}`}>{f.question}</span>
            <Plus className="h-5 w-5 shrink-0 text-gold transition-transform duration-300 group-open:rotate-45" />
          </summary>
          <p className={`px-5 pb-6 text-sm leading-relaxed sm:px-6 sm:text-[15px] ${tone === "dark" ? "text-lavender" : "text-ink/75"}`}>{f.answer}</p>
        </details>
      ))}
      {schema && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />}
    </div>
  );
}
