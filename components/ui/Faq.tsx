"use client";
/**
 * FAQ accordion: answers stay in the HTML (SEO + FAQPage schema), height animates via CSS grid rows
 * (no measuring, no layout jump), chevron rotates, full keyboard support through native buttons.
 */
import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import type { FAQ } from "@/lib/content";

export default function Faq({ items, tone = "dark", schema = true }: { items: FAQ[]; tone?: "dark" | "light"; schema?: boolean }) {
  void tone;
  const [open, setOpen] = useState<number | null>(0);
  const uid = useId();
  const jsonLd = {
    "@context": "https://schema.org", "@type": "FAQPage",
    mainEntity: items.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })),
  };
  return (
    <div data-stagger="0.06" className="space-y-3">
      {items.map((f, i) => {
        const on = open === i;
        return (
          <div key={i} className={`rounded-2xl border bg-card transition-[border-color,box-shadow] duration-300 ${on ? "border-gold/35 shadow-[var(--shadow-gold)]" : "border-line hover:border-gold/25"}`}>
            <h3>
              <button type="button" id={`${uid}-q${i}`} aria-expanded={on} aria-controls={`${uid}-a${i}`} onClick={() => setOpen(on ? null : i)}
                className="flex w-full items-center justify-between gap-4 rounded-2xl p-5 text-left sm:p-6">
                <span className="font-[family-name:var(--font-display)] text-lg leading-snug text-ink sm:text-xl">{f.question}</span>
                <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full border transition-[transform,background-color,border-color,color] duration-300 ease-[var(--ease-cosmic)] ${on ? "rotate-180 border-terracotta bg-terracotta text-card" : "border-line text-gold"}`}>
                  <ChevronDown className="h-4 w-4" />
                </span>
              </button>
            </h3>
            <div id={`${uid}-a${i}`} role="region" inert={!on} aria-labelledby={`${uid}-q${i}`}
              className={`grid transition-[grid-template-rows,opacity] duration-[450ms] ease-[var(--ease-cosmic)] motion-reduce:transition-none ${on ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
              <div className="overflow-hidden">
                <p className="px-5 pb-6 text-sm leading-relaxed text-lavender sm:px-6 sm:text-[15px]">{f.answer}</p>
              </div>
            </div>
          </div>
        );
      })}
      {schema && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />}
    </div>
  );
}
